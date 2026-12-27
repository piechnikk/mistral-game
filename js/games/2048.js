import {
  createListenerScope,
  createOverlay,
  element,
  readBest,
  writeBest,
} from '../core/utils.js';
import {
  addRandomTile,
  createInitialBoard,
  hasMoves,
  move,
} from './2048-engine.js';

const directions = {
  up: '↑',
  down: '↓',
  left: '←',
  right: '→',
};

export default {
  id: '2048',
  title: '2048',
  kicker: 'ARCADE · 04',
  icon: '▤',
  accent: '#ff4d6d',
  players: 1,
  description: 'Łącz jednakowe kafelki przesuwaniem planszy i zdobądź kafelek 2048.',
  mount(root, { setHud }) {
    const scope = createListenerScope();
    const wrap = element('div', 'canvas-wrap game-2048-wrap');
    const boardElement = element('div', 'game-2048-board');
    boardElement.setAttribute('aria-label', 'Plansza gry 2048');
    wrap.append(boardElement);

    const panel = element('div', 'touch-panel');
    const dpad = element('div', 'dpad');
    Object.entries(directions).forEach(([direction, label]) => {
      const button = element('button', 'control-button', label);
      button.type = 'button';
      button.dataset.direction = direction;
      button.setAttribute('aria-label', `Przesuń planszę: ${direction}`);
      scope.on(button, 'click', () => performMove(direction));
      dpad.append(button);
    });
    const newGameButton = element('button', 'control-button', 'NOWA GRA');
    newGameButton.type = 'button';
    const wideControls = element('div', 'wide-controls');
    wideControls.append(newGameButton);
    panel.append(element('p', 'touch-hint', 'Przesuń palcem po planszy, użyj D-padu albo strzałek'), dpad, wideControls);
    root.append(wrap, panel);

    const tiles = Array.from({ length: 16 }, () => {
      const tile = element('div', 'game-2048-tile');
      boardElement.append(tile);
      return tile;
    });

    const bestKey = 'mistral-pixel-2048-best';
    let best = readBest(bestKey);
    let board = createInitialBoard();
    let score = 0;
    let running = false;
    let won = false;
    let touchStart = null;

    const initialOverlay = createOverlay(
      '2048',
      'Łącz jednakowe kafelki. Zdobądź 2048, a potem spróbuj bić swój rekord!',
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
    scope.on(newGameButton, 'click', startGame);

    function maxTile() {
      return Math.max(...board.flat());
    }

    function updateBest() {
      writeBest(bestKey, score);
      best = readBest(bestKey);
    }

    function updateHud(status) {
      setHud({
        score,
        best,
        status: status ?? (running ? `MAKS ${maxTile()}` : 'GET READY'),
      });
    }

    function render() {
      board.flat().forEach((value, index) => {
        const tile = tiles[index];
        tile.textContent = value || '';
        tile.dataset.value = value ? String(value) : 'empty';
        tile.setAttribute('aria-label', value ? `Kafel ${value}` : 'Puste pole');
      });
    }

    function showMessage(title, description, label, action) {
      overlayTitle.textContent = title;
      overlayDescription.textContent = description;
      overlayButton.textContent = label;
      overlayAction = action;
      overlay.hidden = false;
    }

    function startGame() {
      board = createInitialBoard();
      score = 0;
      running = true;
      won = false;
      overlay.hidden = true;
      render();
      updateHud();
    }

    function continueGame() {
      if (!hasMoves(board)) {
        finishGame();
        return;
      }
      running = true;
      overlay.hidden = true;
      updateHud();
    }

    function finishGame() {
      running = false;
      updateBest();
      showMessage('GAME OVER', `Wynik: ${score} punktów. Spróbuj ułożyć planszę lepiej!`, 'GRAJ PONOWNIE →', startGame);
      updateHud('GAME OVER');
    }

    function performMove(direction) {
      if (!running) return;
      const result = move(board, direction);
      if (!result.moved) {
        if (!hasMoves(board)) finishGame();
        return;
      }

      board = addRandomTile(result.board);
      score += result.score;
      updateBest();
      render();

      if (!won && maxTile() >= 2048) {
        won = true;
        running = false;
        showMessage('YOU WIN!', `Osiągnąłeś 2048 i zdobyłeś ${score} punktów. Możesz grać dalej!`, 'GRAJ DALEJ →', continueGame);
        updateHud('YOU WIN!');
        return;
      }
      if (!hasMoves(board)) {
        finishGame();
        return;
      }
      updateHud();
    }

    scope.on(window, 'keydown', (event) => {
      const keyMap = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', w: 'up', s: 'down', a: 'left', d: 'right' };
      const direction = keyMap[event.key];
      if (direction) {
        event.preventDefault();
        performMove(direction);
      }
      if (event.key === ' ' && !running) {
        event.preventDefault();
        overlayAction();
      }
    });

    scope.on(boardElement, 'pointerdown', (event) => {
      touchStart = { x: event.clientX, y: event.clientY };
    });
    scope.on(boardElement, 'pointerup', (event) => {
      if (!touchStart) return;
      const deltaX = event.clientX - touchStart.x;
      const deltaY = event.clientY - touchStart.y;
      touchStart = null;
      if (Math.max(Math.abs(deltaX), Math.abs(deltaY)) < 24) return;
      performMove(Math.abs(deltaX) > Math.abs(deltaY) ? (deltaX > 0 ? 'right' : 'left') : (deltaY > 0 ? 'down' : 'up'));
    });
    scope.on(boardElement, 'pointercancel', () => { touchStart = null; });

    render();
    updateHud();

    return () => scope.dispose();
  },
};
