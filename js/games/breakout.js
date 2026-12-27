import {
  createListenerScope,
  createOverlay,
  element,
  readBest,
  writeBest,
} from '../core/utils.js';

const WIDTH = 360;
const HEIGHT = 440;
const BRICK_COLORS = ['#ff7a00', '#ffc233', '#ff4d6d', '#7ee787', '#65c7ff', '#c792ea'];

export default {
  id: 'breakout',
  title: 'PIXEL BREAK',
  kicker: 'ARCADE · 02',
  icon: '▦',
  accent: '#ffc233',
  players: 1,
  description: 'Rozbij cegiełki, łap rytm odbicia i przejdź przez coraz trudniejsze poziomy.',
  mount(root, { setHud }) {
    const scope = createListenerScope();
    const wrap = element('div', 'canvas-wrap');
    const canvas = element('canvas', 'game-canvas');
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    canvas.setAttribute('aria-label', 'Plansza gry Pixel Break');
    wrap.append(canvas);

    const panel = element('div', 'touch-panel');
    const wideControls = element('div', 'wide-controls');
    const leftButton = element('button', 'control-button', '← LEWO');
    const rightButton = element('button', 'control-button', 'PRWO →');
    const pauseButton = element('button', 'control-button', 'II / PAUZA');
    [leftButton, rightButton, pauseButton].forEach((button) => { button.type = 'button'; });
    wideControls.append(leftButton, rightButton, pauseButton);
    panel.append(element('p', 'touch-hint', 'Przesuń palcem po planszy albo trzymaj przyciski'), wideControls);
    root.append(wrap, panel);

    const context = canvas.getContext('2d');
    const bestKey = 'mistral-pixel-break-best';
    let best = readBest(bestKey);
    let bricks = [];
    let paddle = { x: 145, y: 402, width: 70, height: 12 };
    let ball = { x: 180, y: 380, vx: 0, vy: 0, radius: 6 };
    let score = 0;
    let lives = 3;
    let level = 1;
    let running = false;
    let paused = false;
    let destroyed = false;
    let previousTime = performance.now();
    let frameId = 0;
    let pointerActive = false;
    const keys = { left: false, right: false };

    const initialOverlay = createOverlay(
      'PIXEL BREAK',
      'Odbij piłkę paletką i czyść planszę. Każdy poziom dodaje nowe cegiełki!',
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
      setHud({ score, best, status: paused ? 'PAUZA' : `POZIOM ${level} · ŻYCIA ${lives}` });
    }

    function showMessage(title, description, label, action) {
      overlayTitle.textContent = title;
      overlayDescription.textContent = description;
      overlayButton.textContent = label;
      overlayAction = action;
      overlay.hidden = false;
    }

    function resetBall() {
      const speed = 190 + level * 15;
      ball.x = WIDTH / 2;
      ball.y = paddle.y - 18;
      ball.vx = (Math.random() > 0.5 ? 1 : -1) * speed * 0.55;
      ball.vy = -speed;
    }

    function setupLevel() {
      paddle.x = (WIDTH - paddle.width) / 2;
      bricks = [];
      const columns = 6;
      const rows = Math.min(4 + level, 7);
      const brickWidth = 50;
      const brickHeight = 20;
      const gap = 5;
      const startX = (WIDTH - (columns * brickWidth + (columns - 1) * gap)) / 2;
      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          bricks.push({
            x: startX + column * (brickWidth + gap),
            y: 36 + row * (brickHeight + gap),
            width: brickWidth,
            height: brickHeight,
            color: BRICK_COLORS[row % BRICK_COLORS.length],
          });
        }
      }
      resetBall();
      updateHud();
    }

    function startGame() {
      score = 0;
      lives = 3;
      level = 1;
      running = true;
      paused = false;
      overlay.hidden = true;
      setupLevel();
      previousTime = performance.now();
    }

    function resumeGame() {
      paused = false;
      overlay.hidden = true;
      previousTime = performance.now();
      updateHud();
    }

    function nextLevel() {
      level += 1;
      score += 500;
      running = true;
      paused = false;
      overlay.hidden = true;
      setupLevel();
      previousTime = performance.now();
    }

    function togglePause() {
      if (!running) return;
      if (paused) {
        resumeGame();
      } else {
        paused = true;
        showMessage('PAUZA', 'Piłka zaczeka. Wrócisz, kiedy będziesz gotowy.', 'WZNÓW →', resumeGame);
        updateHud();
      }
    }

    function finishGame() {
      running = false;
      writeBest(bestKey, score);
      best = readBest(bestKey);
      showMessage('GAME OVER', `Zdobyłeś ${score} punktów na poziomie ${level}. Jeszcze jedna próba?`, 'GRAJ PONOWNIE →', startGame);
      updateHud();
    }

    function movePaddleFromPointer(event) {
      const bounds = canvas.getBoundingClientRect();
      const scale = WIDTH / bounds.width;
      const x = (event.clientX - bounds.left) * scale;
      paddle.x = Math.max(0, Math.min(WIDTH - paddle.width, x - paddle.width / 2));
    }

    function update(delta) {
      const paddleSpeed = 250;
      if (keys.left) paddle.x -= paddleSpeed * delta;
      if (keys.right) paddle.x += paddleSpeed * delta;
      paddle.x = Math.max(0, Math.min(WIDTH - paddle.width, paddle.x));

      ball.x += ball.vx * delta;
      ball.y += ball.vy * delta;

      if (ball.x - ball.radius <= 0) {
        ball.x = ball.radius;
        ball.vx = Math.abs(ball.vx);
      } else if (ball.x + ball.radius >= WIDTH) {
        ball.x = WIDTH - ball.radius;
        ball.vx = -Math.abs(ball.vx);
      }
      if (ball.y - ball.radius <= 0) {
        ball.y = ball.radius;
        ball.vy = Math.abs(ball.vy);
      }

      if (
        ball.vy > 0
        && ball.y + ball.radius >= paddle.y
        && ball.y - ball.radius <= paddle.y + paddle.height
        && ball.x >= paddle.x - ball.radius
        && ball.x <= paddle.x + paddle.width + ball.radius
      ) {
        ball.y = paddle.y - ball.radius;
        const relativeHit = (ball.x - (paddle.x + paddle.width / 2)) / (paddle.width / 2);
        const speed = Math.min(360, Math.hypot(ball.vx, ball.vy) * 1.015);
        const angle = relativeHit * 0.85;
        ball.vx = speed * Math.sin(angle);
        ball.vy = -speed * Math.cos(angle);
      }

      for (let index = 0; index < bricks.length; index += 1) {
        const brick = bricks[index];
        const closestX = Math.max(brick.x, Math.min(ball.x, brick.x + brick.width));
        const closestY = Math.max(brick.y, Math.min(ball.y, brick.y + brick.height));
        const distanceX = ball.x - closestX;
        const distanceY = ball.y - closestY;
        if (distanceX * distanceX + distanceY * distanceY <= ball.radius * ball.radius) {
          bricks.splice(index, 1);
          score += 50 * level;
          ball.vy *= -1;
          updateHud();
          break;
        }
      }

      if (ball.y - ball.radius > HEIGHT) {
        lives -= 1;
        if (lives <= 0) {
          finishGame();
          return;
        }
        resetBall();
        updateHud();
      }

      if (bricks.length === 0 && running) {
        running = false;
        showMessage('LEVEL CLEAR!', `Poziom ${level} wyczyszczony. Bonus: 500 punktów.`, 'DALSZY POZIOM →', nextLevel);
        updateHud();
      }
    }

    function draw() {
      context.fillStyle = '#08090e';
      context.fillRect(0, 0, WIDTH, HEIGHT);
      context.strokeStyle = '#191722';
      for (let x = 0; x < WIDTH; x += 30) {
        context.beginPath(); context.moveTo(x, 0); context.lineTo(x, HEIGHT); context.stroke();
      }
      for (let y = 0; y < HEIGHT; y += 30) {
        context.beginPath(); context.moveTo(0, y); context.lineTo(WIDTH, y); context.stroke();
      }

      bricks.forEach((brick) => {
        context.fillStyle = '#09090d';
        context.fillRect(brick.x + 3, brick.y + 3, brick.width, brick.height);
        context.fillStyle = brick.color;
        context.fillRect(brick.x, brick.y, brick.width, brick.height);
        context.fillStyle = '#ffffff55';
        context.fillRect(brick.x + 4, brick.y + 4, brick.width - 8, 3);
      });

      context.fillStyle = '#ff7a00';
      context.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
      context.fillStyle = '#ffc233';
      context.fillRect(paddle.x + 5, paddle.y, paddle.width - 10, 3);
      context.fillStyle = '#fff8e7';
      context.fillRect(Math.round(ball.x - ball.radius), Math.round(ball.y - ball.radius), ball.radius * 2, ball.radius * 2);
      context.fillStyle = '#ffc233';
      context.fillRect(Math.round(ball.x - ball.radius + 2), Math.round(ball.y - ball.radius + 2), 3, 3);

      context.fillStyle = '#aaa3b2';
      context.font = '10px monospace';
      context.fillText(`LV ${level}`, 12, 20);
      for (let index = 0; index < lives; index += 1) {
        context.fillStyle = '#ff7a00';
        context.fillRect(WIDTH - 18 - index * 14, 12, 8, 8);
      }
    }

    function frame(time) {
      if (destroyed) return;
      const delta = Math.min((time - previousTime) / 1000, 0.032);
      previousTime = time;
      if (running && !paused) update(delta);
      draw();
      frameId = requestAnimationFrame(frame);
    }

    function bindHold(button, key) {
      const release = () => { keys[key] = false; button.classList.remove('pressed'); };
      scope.on(button, 'pointerdown', (event) => {
        event.preventDefault();
        keys[key] = true;
        button.classList.add('pressed');
      });
      ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => scope.on(button, type, release));
    }
    bindHold(leftButton, 'left');
    bindHold(rightButton, 'right');
    scope.on(pauseButton, 'click', togglePause);

    scope.on(window, 'keydown', (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'a') keys.left = true;
      if (event.key === 'ArrowRight' || event.key === 'd') keys.right = true;
      if (event.key === ' ') {
        event.preventDefault();
        if (!running) startGame();
        else togglePause();
      }
    });
    scope.on(window, 'keyup', (event) => {
      if (event.key === 'ArrowLeft' || event.key === 'a') keys.left = false;
      if (event.key === 'ArrowRight' || event.key === 'd') keys.right = false;
    });
    scope.on(canvas, 'pointerdown', (event) => {
      pointerActive = true;
      movePaddleFromPointer(event);
    });
    scope.on(canvas, 'pointermove', (event) => {
      if (pointerActive) movePaddleFromPointer(event);
    });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) => scope.on(canvas, type, () => { pointerActive = false; }));

    setupLevel();
    running = false;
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
