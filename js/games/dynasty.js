import {
  createListenerScope,
  createOverlay,
  element,
  readBest,
  writeBest,
} from '../core/utils.js';
import { TOTAL_ROUNDS, chooseOption, createDynastyState } from './dynasty-engine.js';

const RESOURCE_LABELS = { people: 'LUD', treasury: 'SKARB', army: 'ARMIA', faith: 'WIARA' };

export default {
  id: 'dynasty',
  title: 'PIXEL DYNASTY',
  kicker: 'ARCADE · 05',
  icon: '♜',
  accent: '#c792ea',
  players: 1,
  description: 'Podejmuj decyzje swipe’ami i utrzymaj równowagę czterech zasobów królestwa.',
  mount(root, { setHud }) {
    const scope = createListenerScope();
    const wrap = element('div', 'dynasty-wrap');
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
    const cardTitle = element('h2');
    const cardText = element('p');
    const choices = element('div', 'dynasty-choices');
    const leftButton = element('button', 'control-button dynasty-choice');
    const rightButton = element('button', 'control-button dynasty-choice');
    [leftButton, rightButton].forEach((button) => { button.type = 'button'; });
    choices.append(leftButton, rightButton);
    card.append(element('p', 'eyebrow', 'TWOJA DECYZJA'), cardTitle, cardText, choices);
    wrap.append(resourcesElement, card);

    const panel = element('div', 'touch-panel');
    panel.append(element('p', 'touch-hint', 'Przesuń palcem w lewo lub w prawo albo dotknij jednej z decyzji'));
    root.append(wrap, panel);

    const bestKey = 'mistral-pixel-dynasty-best';
    let best = readBest(bestKey);
    let state = createDynastyState();
    let running = false;
    let touchStart = null;

    const initialOverlay = createOverlay(
      'PIXEL DYNASTY',
      'Osiem decyzji. Jeden błąd może zakończyć Twoją dynastię. Utrzymaj wszystkie zasoby między 0 a 100.',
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
        status: status ?? `DECYZJA ${Math.min(state.round + 1, TOTAL_ROUNDS)}/${TOTAL_ROUNDS}`,
      });
    }

    function render() {
      resourceNodes.forEach(({ key, node, value, fill }) => {
        const current = state.resources[key];
        value.textContent = current;
        fill.style.width = `${current}%`;
        node.classList.toggle('danger', current <= 20 || current >= 80);
      });
      cardTitle.textContent = state.decision.title;
      cardText.textContent = state.decision.text;
      leftButton.textContent = `← ${state.decision.options.left.label}`;
      rightButton.textContent = `${state.decision.options.right.label} →`;
    }

    function startGame() {
      state = createDynastyState();
      running = true;
      overlay.hidden = true;
      render();
      updateHud();
    }

    function choose(side) {
      if (!running) return;
      state = chooseOption(state, side);
      render();
      if (state.status === 'playing') {
        updateHud();
        return;
      }

      running = false;
      updateBest();
      const won = state.status === 'won';
      overlayTitle.textContent = won ? 'DYNASTIA PRZETRWAŁA!' : 'DYNASTIA UPADŁA';
      overlayDescription.textContent = `Wynik: ${state.score} punktów po ${state.round} decyzjach.`;
      overlayButton.textContent = 'GRAJ PONOWNIE →';
      overlay.hidden = false;
      updateHud(won ? 'YOU WIN!' : 'GAME OVER');
    }

    scope.on(leftButton, 'click', () => choose('left'));
    scope.on(rightButton, 'click', () => choose('right'));
    scope.on(window, 'keydown', (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'a') choose('left');
      if (event.key === 'ArrowRight' || event.key === 'd') choose('right');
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
