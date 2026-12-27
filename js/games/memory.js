import {
  createListenerScope,
  createOverlay,
  element,
  readBest,
  shuffle,
  writeBest,
} from '../core/utils.js';

const SYMBOLS = ['◆', '●', '▲', '■', '★', '✚', '♥', '⚡'];

export default {
  id: 'memory',
  title: 'PIXEL MEMORY',
  kicker: 'ARCADE · 03',
  icon: '◇',
  accent: '#86efac',
  players: 1,
  description: 'Odkrywaj karty i łącz pary. Mniej ruchów i sekund daje większy bonus.',
  mount(root, { setHud }) {
    const scope = createListenerScope();
    const board = element('div', 'memory-board');
    board.setAttribute('aria-label', 'Plansza gry Pixel Memory');
    const legend = element('div', 'memory-legend');
    legend.append(element('span', '', '8 par'), element('span', '', 'same symbole'));
    const panel = element('div', 'touch-panel');
    panel.append(legend, element('p', 'touch-hint', 'Dotknij karty, aby je odkryć. Zapamiętaj ich pozycje!'));
    root.append(board, panel);

    const bestKey = 'mistral-pixel-memory-best';
    let best = readBest(bestKey);
    let deck = [];
    let cards = [];
    let flipped = [];
    let matched = new Set();
    let moves = 0;
    let elapsed = 0;
    let score = 0;
    let running = false;
    let lock = false;
    let timerId = 0;
    let flipTimeout = 0;
    let startedAt = 0;

    const initialOverlay = createOverlay(
      'PIXEL MEMORY',
      'Znajdź wszystkie pary. Każdy ruch i sekunda wpływają na końcowy bonus!',
      'START →',
      () => {},
    );
    const overlay = initialOverlay.overlay;
    const overlayTitle = overlay.querySelector('h2');
    const overlayDescription = overlay.querySelector('p');
    const overlayButton = overlay.querySelector('button');
    let overlayAction = startGame;
    overlayButton.addEventListener('click', () => overlayAction());
    root.append(overlay);

    function updateHud() {
      setHud({
        score,
        best,
        status: `PARY ${matched.size / 2}/8 · ${elapsed}s`,
      });
    }

    function showMessage(title, description, label, action) {
      overlayTitle.textContent = title;
      overlayDescription.textContent = description;
      overlayButton.textContent = label;
      overlayAction = action;
      overlay.hidden = false;
    }

    function renderCards() {
      cards.forEach((card, index) => {
        const isMatched = matched.has(index);
        const isFlipped = isMatched || flipped.includes(index);
        card.textContent = isFlipped ? deck[index].symbol : '?';
        card.classList.toggle('flipped', isFlipped && !isMatched);
        card.classList.toggle('matched', isMatched);
        card.disabled = !running || isMatched;
        card.setAttribute('aria-label', isFlipped ? `Karta ${index + 1}: ${deck[index].symbol}` : `Karta ${index + 1}: zakryta`);
      });
    }

    function clearTimer() {
      window.clearInterval(timerId);
      timerId = 0;
    }

    function startGame() {
      window.clearTimeout(flipTimeout);
      clearTimer();
      deck = shuffle([...SYMBOLS, ...SYMBOLS]).map((symbol, index) => ({ symbol, id: index }));
      flipped = [];
      matched = new Set();
      moves = 0;
      elapsed = 0;
      score = 0;
      lock = false;
      running = true;
      startedAt = Date.now();
      overlay.hidden = true;
      cards.forEach((card, index) => {
        if (!card.dataset.bound) {
          scope.on(card, 'click', () => flipCard(index));
          card.dataset.bound = 'true';
        }
      });
      renderCards();
      updateHud();
      timerId = window.setInterval(() => {
        elapsed = Math.floor((Date.now() - startedAt) / 1000);
        updateHud();
      }, 1000);
    }

    function finishGame() {
      running = false;
      clearTimer();
      const timeBonus = Math.max(0, 5000 - moves * 75 - elapsed * 10);
      score += timeBonus;
      writeBest(bestKey, score);
      best = readBest(bestKey);
      renderCards();
      showMessage('YOU WIN!', `${moves} ruchów · ${elapsed}s · bonus ${timeBonus} pkt. Świetny refleks!`, 'GRAJ PONOWNIE →', startGame);
      updateHud();
    }

    function flipCard(index) {
      if (!running || lock || matched.has(index) || flipped.includes(index)) return;
      flipped.push(index);
      renderCards();

      if (flipped.length === 2) {
        moves += 1;
        lock = true;
        const [first, second] = flipped;
        if (deck[first].symbol === deck[second].symbol) {
          matched.add(first);
          matched.add(second);
          flipped = [];
          lock = false;
          score = (matched.size / 2) * 1000;
          renderCards();
          updateHud();
          if (matched.size === deck.length) finishGame();
        } else {
          updateHud();
          flipTimeout = window.setTimeout(() => {
            flipped = [];
            lock = false;
            renderCards();
          }, 650);
        }
      }
    }

    deck = shuffle([...SYMBOLS, ...SYMBOLS]).map((symbol, index) => ({ symbol, id: index }));
    cards = deck.map((_, index) => {
      const card = element('button', 'memory-card', '?');
      card.type = 'button';
      card.disabled = true;
      board.append(card);
      return card;
    });
    updateHud();
    showMessage('PIXEL MEMORY', 'Znajdź wszystkie pary. Każdy ruch i sekunda wpływają na końcowy bonus!', 'START →', startGame);

    return () => {
      running = false;
      clearTimer();
      window.clearTimeout(flipTimeout);
      scope.dispose();
    };
  },
};
