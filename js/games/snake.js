import {
  createListenerScope,
  createOverlay,
  element,
  readBest,
  writeBest,
} from '../core/utils.js';

const BOARD_SIZE = 360;
const CELL_SIZE = 20;
const GRID_SIZE = BOARD_SIZE / CELL_SIZE;

const directions = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export default {
  id: 'snake',
  title: 'PIXEL SNAKE',
  kicker: 'ARCADE · 01',
  icon: '↯',
  accent: '#ff7a00',
  players: 1,
  description: 'Zbieraj pomarańczowe piksele, rosnij i nie wchodź w własny ogon.',
  mount(root, { setHud }) {
    const scope = createListenerScope();
    const wrap = element('div', 'canvas-wrap');
    const canvas = element('canvas', 'game-canvas');
    canvas.width = BOARD_SIZE;
    canvas.height = BOARD_SIZE;
    canvas.setAttribute('aria-label', 'Plansza gry Pixel Snake');
    wrap.append(canvas);

    const panel = element('div', 'touch-panel');
    const dpad = element('div', 'dpad');
    const labels = { up: '↑', down: '↓', left: '←', right: '→' };
    Object.keys(directions).forEach((direction) => {
      const button = element('button', 'control-button', labels[direction]);
      button.type = 'button';
      button.dataset.direction = direction;
      button.setAttribute('aria-label', `Idź ${direction === 'up' ? 'w górę' : direction === 'down' ? 'w dół' : direction === 'left' ? 'w lewo' : 'w prawo'}`);
      scope.on(button, 'click', () => changeDirection(direction));
      dpad.append(button);
    });
    const pauseButton = element('button', 'control-button', 'II / PAUZA');
    pauseButton.type = 'button';
    const wideControls = element('div', 'wide-controls');
    wideControls.append(pauseButton);
    panel.append(element('p', 'touch-hint', 'Przesuń palcem po planszy lub użyj strzałek'), dpad, wideControls);
    root.append(wrap, panel);

    const context = canvas.getContext('2d');
    const bestKey = 'mistral-pixel-snake-best';
    let best = readBest(bestKey);
    let snake = [];
    let food = { x: 0, y: 0 };
    let direction = directions.right;
    let nextDirection = directions.right;
    let score = 0;
    let speed = 140;
    let running = false;
    let paused = false;
    let destroyed = false;
    let previousTime = performance.now();
    let accumulator = 0;
    let frameId = 0;
    let touchStart = null;

    const initialOverlay = createOverlay(
      'PIXEL SNAKE',
      'Zbieraj piksele. Im dłuższy wąż, tym większa energia — ale uważaj na ściany i siebie!',
      'START →',
      () => {},
    );
    const overlay = initialOverlay.overlay;
    const overlayTitle = overlay.querySelector('h2');
    const overlayDescription = overlay.querySelector('p');
    const overlayButton = overlay.querySelector('button');
    let overlayAction = startGame;
    overlayButton.addEventListener('click', () => overlayAction());
    wrap.append(overlay);

    function updateHud() {
      setHud({
        score,
        best,
        status: paused ? 'PAUZA' : running ? `DŁUGOŚĆ ${snake.length}` : 'GET READY',
      });
    }

    function placeFood() {
      const freeCells = [];
      for (let y = 0; y < GRID_SIZE; y += 1) {
        for (let x = 0; x < GRID_SIZE; x += 1) {
          if (!snake.some((segment) => segment.x === x && segment.y === y)) freeCells.push({ x, y });
        }
      }
      food = freeCells[Math.floor(Math.random() * freeCells.length)] || { x: 0, y: 0 };
    }

    function resetState() {
      snake = [{ x: 8, y: 9 }, { x: 7, y: 9 }, { x: 6, y: 9 }];
      direction = directions.right;
      nextDirection = directions.right;
      score = 0;
      speed = 140;
      accumulator = 0;
      placeFood();
    }

    function showMessage(title, description, label, action) {
      overlayTitle.textContent = title;
      overlayDescription.textContent = description;
      overlayButton.textContent = label;
      overlayAction = action;
      overlay.hidden = false;
    }

    function startGame() {
      resetState();
      running = true;
      paused = false;
      overlay.hidden = true;
      previousTime = performance.now();
      updateHud();
    }

    function resumeGame() {
      paused = false;
      overlay.hidden = true;
      previousTime = performance.now();
      updateHud();
    }

    function changeDirection(next) {
      const chosen = directions[next];
      if (!chosen || !running || paused) return;
      if (chosen.x === -direction.x && chosen.y === -direction.y) return;
      nextDirection = chosen;
    }

    function togglePause() {
      if (!running) return;
      if (paused) {
        resumeGame();
      } else {
        paused = true;
        showMessage('PAUZA', 'Odpocznij chwilę. Twój wąż poczeka.', 'WZNÓW →', resumeGame);
        updateHud();
      }
    }
    scope.on(pauseButton, 'click', togglePause);

    function finishGame() {
      running = false;
      writeBest(bestKey, score);
      best = readBest(bestKey);
      showMessage('GAME OVER', `Twój wynik: ${score} punktów. Spróbuj jeszcze raz!`, 'GRAJ PONOWNIE →', startGame);
      updateHud();
    }

    function tick() {
      direction = nextDirection;
      const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
      const hitWall = head.x < 0 || head.x >= GRID_SIZE || head.y < 0 || head.y >= GRID_SIZE;
      const hitSelf = snake.some((segment) => segment.x === head.x && segment.y === head.y);
      if (hitWall || hitSelf) {
        finishGame();
        return;
      }

      snake.unshift(head);
      if (head.x === food.x && head.y === food.y) {
        score += 10;
        speed = Math.max(65, 140 - Math.floor(score / 50) * 8);
        placeFood();
      } else {
        snake.pop();
      }
      updateHud();
    }

    function draw() {
      context.fillStyle = '#08090e';
      context.fillRect(0, 0, BOARD_SIZE, BOARD_SIZE);
      context.strokeStyle = '#191722';
      context.lineWidth = 1;
      for (let index = 0; index <= GRID_SIZE; index += 1) {
        context.beginPath();
        context.moveTo(index * CELL_SIZE, 0);
        context.lineTo(index * CELL_SIZE, BOARD_SIZE);
        context.stroke();
        context.beginPath();
        context.moveTo(0, index * CELL_SIZE);
        context.lineTo(BOARD_SIZE, index * CELL_SIZE);
        context.stroke();
      }

      context.fillStyle = '#ff7a00';
      context.fillRect(food.x * CELL_SIZE + 3, food.y * CELL_SIZE + 3, CELL_SIZE - 6, CELL_SIZE - 6);
      context.fillStyle = '#ffc233';
      context.fillRect(food.x * CELL_SIZE + 7, food.y * CELL_SIZE + 7, 6, 6);

      snake.forEach((segment, index) => {
        context.fillStyle = index === 0 ? '#ffc233' : index % 2 === 0 ? '#ff7a00' : '#e85d04';
        context.fillRect(segment.x * CELL_SIZE + 1, segment.y * CELL_SIZE + 1, CELL_SIZE - 2, CELL_SIZE - 2);
        if (index === 0) {
          context.fillStyle = '#171018';
          const eyeX = segment.x * CELL_SIZE + (direction.x < 0 ? 4 : 12);
          const eyeY = segment.y * CELL_SIZE + (direction.y < 0 ? 4 : 12);
          context.fillRect(eyeX, eyeY, 4, 4);
        }
      });
    }

    function frame(time) {
      if (destroyed) return;
      const delta = Math.min(time - previousTime, 100);
      previousTime = time;
      if (running && !paused) {
        accumulator += delta;
        while (accumulator >= speed && running) {
          accumulator -= speed;
          tick();
        }
      }
      draw();
      frameId = requestAnimationFrame(frame);
    }

    scope.on(window, 'keydown', (event) => {
      const keyMap = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
      const next = keyMap[event.key];
      if (next) {
        event.preventDefault();
        changeDirection(next);
      }
      if (event.key === ' ') {
        event.preventDefault();
        if (!running) startGame();
        else togglePause();
      }
    });

    scope.on(canvas, 'pointerdown', (event) => {
      touchStart = { x: event.clientX, y: event.clientY };
    });
    scope.on(canvas, 'pointerup', (event) => {
      if (!touchStart) return;
      const deltaX = event.clientX - touchStart.x;
      const deltaY = event.clientY - touchStart.y;
      touchStart = null;
      if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 24) return;
      changeDirection(Math.abs(deltaX) > Math.abs(deltaY) ? (deltaX > 0 ? 'right' : 'left') : (deltaY > 0 ? 'down' : 'up'));
    });
    scope.on(canvas, 'pointercancel', () => { touchStart = null; });

    resetState();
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
