import {
  createListenerScope,
  createOverlay,
  element,
  readBest,
  writeBest,
} from '../core/utils.js';
import {
  FLAP_HEIGHT,
  FLAP_WIDTH,
  PIPE_GAP,
  PIPE_WIDTH,
  createFlapState,
  flap,
  stepFlap,
} from './flap-engine.js';

export default {
  id: 'flap',
  title: 'PIXEL FLAP',
  kicker: 'ARCADE · 06',
  icon: '➤',
  accent: '#93c5fd',
  players: 1,
  description: 'Lecąca pikselowa postać, przeszkody i szybkie rundy na jeden palec.',
  mount(root, { setHud }) {
    const scope = createListenerScope();
    const wrap = element('div', 'canvas-wrap');
    const canvas = element('canvas', 'game-canvas');
    canvas.width = FLAP_WIDTH;
    canvas.height = FLAP_HEIGHT;
    canvas.setAttribute('aria-label', 'Plansza gry Pixel Flap');
    wrap.append(canvas);

    const panel = element('div', 'touch-panel');
    const flapButton = element('button', 'control-button flap-button', 'FLAP / DOTKNIJ');
    flapButton.type = 'button';
    const wideControls = element('div', 'wide-controls');
    wideControls.append(flapButton);
    panel.append(element('p', 'touch-hint', 'Dotknij planszy, przycisku albo spacji, aby wzbić się w górę'), wideControls);
    root.append(wrap, panel);

    const context = canvas.getContext('2d');
    const bestKey = 'mistral-pixel-flap-best';
    let best = readBest(bestKey);
    let state = createFlapState();
    let destroyed = false;
    let finished = false;
    let previousTime = performance.now();
    let frameId = 0;

    const initialOverlay = createOverlay(
      'PIXEL FLAP',
      'Jedno dotknięcie daje impuls w górę. Przelatuj przez szczeliny i bij rekord!',
      'START →',
      startGame,
    );
    const overlay = initialOverlay.overlay;
    const overlayTitle = overlay.querySelector('h2');
    const overlayDescription = overlay.querySelector('p');
    const overlayButton = overlay.querySelector('button');
    wrap.append(overlay);

    function updateHud(status) {
      setHud({
        score: state.score,
        best,
        status: status ?? (state.status === 'playing' ? 'LOT' : 'GET READY'),
      });
    }

    function startGame() {
      state = flap(createFlapState());
      finished = false;
      overlay.hidden = true;
      overlayButton.textContent = 'START →';
      previousTime = performance.now();
      updateHud();
      draw();
    }

    function doFlap() {
      if (state.status === 'ready') {
        startGame();
        return;
      }
      if (state.status === 'playing') {
        state = flap(state);
        updateHud();
      }
    }

    function finishGame() {
      if (finished) return;
      finished = true;
      writeBest(bestKey, state.score);
      best = readBest(bestKey);
      overlayTitle.textContent = 'GAME OVER';
      overlayDescription.textContent = `Wynik: ${state.score} punktów. Jeszcze jedna próba?`;
      overlayButton.textContent = 'GRAJ PONOWNIE →';
      overlay.hidden = false;
      updateHud('GAME OVER');
    }

    function draw() {
      context.fillStyle = '#08090e';
      context.fillRect(0, 0, FLAP_WIDTH, FLAP_HEIGHT);
      context.strokeStyle = '#191722';
      for (let x = 0; x < FLAP_WIDTH; x += 30) {
        context.beginPath(); context.moveTo(x, 0); context.lineTo(x, FLAP_HEIGHT); context.stroke();
      }
      for (let y = 0; y < FLAP_HEIGHT; y += 30) {
        context.beginPath(); context.moveTo(0, y); context.lineTo(FLAP_WIDTH, y); context.stroke();
      }

      state.pipes.forEach((pipe) => {
        const gapTop = pipe.gapY - PIPE_GAP / 2;
        const gapBottom = pipe.gapY + PIPE_GAP / 2;
        context.fillStyle = '#ff7a00';
        context.fillRect(pipe.x, 0, PIPE_WIDTH, gapTop);
        context.fillRect(pipe.x, gapBottom, PIPE_WIDTH, FLAP_HEIGHT - gapBottom);
        context.fillStyle = '#ffc233';
        context.fillRect(pipe.x + 5, gapTop - 8, PIPE_WIDTH - 10, 8);
        context.fillRect(pipe.x + 5, gapBottom, PIPE_WIDTH - 10, 8);
      });

      const { bird } = state;
      context.fillStyle = '#ffc233';
      context.fillRect(Math.round(bird.x - bird.radius), Math.round(bird.y - bird.radius), bird.radius * 2, bird.radius * 2);
      context.fillStyle = '#171018';
      context.fillRect(Math.round(bird.x + 2), Math.round(bird.y - 6), 4, 4);
      context.fillStyle = '#ff7a00';
      context.fillRect(Math.round(bird.x - bird.radius - 5), Math.round(bird.y - 3), 5, 6);

      context.fillStyle = '#fff8e7';
      context.font = 'bold 20px monospace';
      context.fillText(String(state.score), FLAP_WIDTH / 2 - 5, 34);
    }

    function frame(time) {
      if (destroyed) return;
      const delta = Math.min((time - previousTime) / 1000, 0.032);
      previousTime = time;
      if (state.status === 'playing') {
        const previousScore = state.score;
        state = stepFlap(state, delta);
        if (state.score > best) {
          best = state.score;
          writeBest(bestKey, best);
        }
        if (state.score !== previousScore) updateHud();
        if (state.status === 'over') finishGame();
      }
      draw();
      frameId = requestAnimationFrame(frame);
    }

    scope.on(canvas, 'pointerdown', (event) => { event.preventDefault(); doFlap(); });
    scope.on(flapButton, 'click', doFlap);
    scope.on(window, 'keydown', (event) => {
      if (event.key === ' ' || event.key === 'ArrowUp') {
        event.preventDefault();
        if (!finished && state.status === 'ready') startGame();
        else doFlap();
      }
    });

    updateHud();
    draw();
    frameId = requestAnimationFrame(frame);
    return () => {
      destroyed = true;
      cancelAnimationFrame(frameId);
      scope.dispose();
    };
  },
};
