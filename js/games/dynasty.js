import {
  createListenerScope,
  createOverlay,
  element,
  readBest,
  writeBest,
} from '../core/utils.js';
import {
  RALLY_COST,
  RALLY_RESTORE,
  TOTAL_ROUNDS,
  chooseOption,
  createDynastyState,
  rally,
} from './dynasty-engine.js';

const RESOURCE_LABELS = { people: 'LUD', treasury: 'SKARB', army: 'ARMIA', faith: 'WIARA' };

function formatEffects(option) {
  return Object.entries(option.effects)
    .map(([key, value]) => `${value > 0 ? '+' : ''}${value} ${RESOURCE_LABELS[key]}`)
    .join(' · ');
}

export default {
  id: 'dynasty',
  title: 'PIXEL DYNASTY',
  kicker: 'ARCADE · 05',
  icon: '♜',
  accent: '#c4b5fd',
  players: 1,
  description: 'Prowadź królestwo przez 12 rund, kryzysy i trudne kompromisy.',
  mount(root, { setHud }) {
    const scope = createListenerScope();
    const wrap = element('div', 'dynasty-wrap');
    const meta = element('div', 'dynasty-meta');
    const roundLabel = element('span', 'dynasty-round');
    const streakLabel = element('span', 'dynasty-streak');
    meta.append(roundLabel, streakLabel);
    const progress = element('div', 'dynasty-progress');
    const progressFill = element('span');
    progress.append(progressFill);

    const resourcesElement = element('div', 'dynasty-resources');
    const resourceNodes = Object.entries(RESOURCE_LABELS).map(([key, label]) => {
      const node = element('div', 'resource');
      const value = element('strong', 'resource-value', '60');
      const fill = element('span', 'resource-fill');
      const track = element('div', 'resource-track');
      track.append(fill);
      node.append(element('span', 'resource-label', label), value, track);
      resourcesElement.append(node);
      return { key, node, value, fill };
    });

    const card = element('div', 'dynasty-card');
    const cardKicker = element('p', 'eyebrow', 'TWOJA DECYZJA');
    const cardTitle = element('h2');
    const cardText = element('p');
    const choices = element('div', 'dynasty-choices');
    const leftButton = element('button', 'control-button dynasty-choice');
    const rightButton = element('button', 'control-button dynasty-choice');
    const leftLabel = element('span');
    const leftEffects = element('small');
    const rightLabel = element('span');
    const rightEffects = element('small');
    leftButton.append(leftLabel, leftEffects);
    rightButton.append(rightLabel, rightEffects);
    [leftButton, rightButton].forEach((button) => { button.type = 'button'; });
    choices.append(leftButton, rightButton);
    const rallyButton = element('button', 'control-button dynasty-rally');
    rallyButton.type = 'button';
    card.append(cardKicker, cardTitle, cardText, choices, rallyButton);
    wrap.append(meta, progress, resourcesElement, card);

    const panel = element('div', 'touch-panel');
    panel.append(element('p', 'touch-hint', 'Swipe w lewo lub w prawo, przyciski decyzji albo klawiatura. Rally możesz użyć raz.'));
    root.append(wrap, panel);

    const bestKey = 'mistral-pixel-dynasty-best';
    let best = readBest(bestKey);
    let state = createDynastyState();
    let running = false;
    let touchStart = null;

    const initialOverlay = createOverlay(
      'PIXEL DYNASTY',
      'Dwanaście rund i kryzysy co czwarta runda. Utrzymaj równowagę zasobów. Rally przywraca najsłabszy zasób raz na grę.',
      'START →',
      startGame,
    );
    const overlay = initialOverlay.overlay;
    const overlayTitle = overlay.querySelector('h2');
    const overlayDescription = overlay.querySelector('p');
    const overlayButton = overlay.querySelector('button');
    wrap.append(overlay);

    function updateBest() {
      writeBest(bestKey, state.score);
      best = readBest(bestKey);
    }

    function updateHud(status) {
      setHud({
        score: state.score,
        best,
        status: status ?? `RUNDA ${Math.min(state.round + 1, TOTAL_ROUNDS)}/${TOTAL_ROUNDS}${state.streak > 1 ? ` · SERIA ${state.streak}` : ''}`,
      });
    }

    function render() {
      roundLabel.textContent = `RUNDA ${Math.min(state.round + 1, TOTAL_ROUNDS)}/${TOTAL_ROUNDS}`;
      streakLabel.textContent = state.streak > 1 ? `SERIA ×${state.streak}` : 'RÓWNOWAGA = BONUS';
      progressFill.style.width = `${Math.min(100, (state.round / TOTAL_ROUNDS) * 100)}%`;
      resourceNodes.forEach(({ key, node, value, fill }) => {
        const current = state.resources[key];
        value.textContent = current;
        fill.style.width = `${current}%`;
        node.classList.toggle('danger', current <= 20 || current >= 80);
      });
      cardKicker.textContent = state.decision.crisis ? 'KRYZYS · TWOJA DECYZJA' : 'TWOJA DECYZJA';
      cardKicker.classList.toggle('crisis', Boolean(state.decision.crisis));
      cardTitle.textContent = state.decision.title;
      cardText.textContent = state.decision.text;
      leftLabel.textContent = `← ${state.decision.options.left.label}`;
      leftEffects.textContent = formatEffects(state.decision.options.left);
      rightLabel.textContent = `${state.decision.options.right.label} →`;
      rightEffects.textContent = formatEffects(state.decision.options.right);
      rallyButton.disabled = !running || state.rallyUsed;
      rallyButton.textContent = state.rallyUsed ? 'RALLY WYKORZYSTANY' : `RALLY +${RALLY_RESTORE} / -${RALLY_COST} PKT`;
    }

    function startGame() {
      state = createDynastyState();
      running = true;
      overlay.hidden = true;
      overlayButton.textContent = 'START →';
      render();
      updateHud();
    }

    function choose(side) {
      if (!running) return;
      state = chooseOption(state, side);
      running = state.status === 'playing';
      render();
      if (running) {
        updateHud();
        return;
      }

      updateBest();
      const won = state.status === 'won';
      overlayTitle.textContent = won ? 'DYNASTIA PRZETRWAŁA!' : 'DYNASTIA UPADŁA';
      overlayDescription.textContent = `Wynik: ${state.score} punktów po ${state.round} decyzjach.`;
      overlayButton.textContent = 'GRAJ PONOWNIE →';
      overlay.hidden = false;
      updateHud(won ? 'YOU WIN!' : 'GAME OVER');
    }

    function useRally() {
      if (!running || state.rallyUsed) return;
      state = rally(state);
      render();
      updateHud();
    }

    scope.on(leftButton, 'click', () => choose('left'));
    scope.on(rightButton, 'click', () => choose('right'));
    scope.on(rallyButton, 'click', useRally);
    scope.on(window, 'keydown', (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'a') {
        event.preventDefault();
        choose('left');
      }
      if (event.key === 'ArrowRight' || event.key === 'd') {
        event.preventDefault();
        choose('right');
      }
      if (event.key === 'r' || event.key === 'R') useRally();
      if (event.key === ' ' && !running) {
        event.preventDefault();
        startGame();
      }
    });
    scope.on(card, 'pointerdown', (event) => { touchStart = { x: event.clientX, y: event.clientY }; });
    scope.on(card, 'pointerup', (event) => {
      if (!touchStart) return;
      const deltaX = event.clientX - touchStart.x;
      touchStart = null;
      if (Math.abs(deltaX) >= 24) choose(deltaX > 0 ? 'right' : 'left');
    });
    scope.on(card, 'pointercancel', () => { touchStart = null; });

    render();
    updateHud('GET READY');
    return () => scope.dispose();
  },
};
