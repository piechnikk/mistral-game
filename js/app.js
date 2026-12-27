import { getGame, listGames, registerGame } from './core/registry.js';
import { element, formatScore } from './core/utils.js';
import snake from './games/snake.js';
import breakout from './games/breakout.js';
import memory from './games/memory.js';
import game2048 from './games/2048.js';
import dynasty from './games/dynasty.js';
import flap from './games/flap.js';

[snake, breakout, memory, game2048, dynasty, flap].forEach(registerGame);

const menuScreen = document.querySelector('#menu-screen');
const gameScreen = document.querySelector('#game-screen');
const gameList = document.querySelector('#game-list');
const gameRoot = document.querySelector('#game-root');
const gameTitle = document.querySelector('#game-title');
const gameKicker = document.querySelector('#game-kicker');
const scoreValue = document.querySelector('#score-value');
const statusValue = document.querySelector('#status-value');
const bestValue = document.querySelector('#best-value');
const backButton = document.querySelector('#back-button');
const restartButton = document.querySelector('#restart-button');

let activeGame = null;
let disposeActiveGame = null;

function renderMenu() {
  const games = listGames();
  gameList.replaceChildren();
  document.querySelector('#game-count').textContent = `${String(games.length).padStart(2, '0')} tytuły`;

  games.forEach((game, index) => {
    const card = element('article', 'game-card');
    card.style.setProperty('--card-accent', game.accent);

    const art = element('div', 'card-art');
    art.append(
      element('span', 'card-number', String(index + 1).padStart(2, '0')),
      element('span', 'card-players', game.players === 1 ? '1P' : `${game.players}P`),
      element('span', 'pixel-icon', game.icon),
    );

    const body = element('div', 'card-body');
    const playButton = element('button', 'play-button', 'GRAJ →');
    playButton.type = 'button';
    playButton.setAttribute('aria-label', `Uruchom grę ${game.title}`);
    playButton.addEventListener('click', () => { window.location.hash = `game/${game.id}`; });
    body.append(element('h3', '', game.title), element('p', '', game.description), playButton);
    card.append(art, body);
    gameList.append(card);
  });
}

function setHud({ score = 0, status = 'GET READY', best, bestLabel } = {}) {
  scoreValue.textContent = formatScore(score);
  statusValue.textContent = status;
  bestValue.textContent = bestLabel ?? `BEST ${formatScore(best ?? 0)}`;
}

function disposeGame() {
  if (typeof disposeActiveGame === 'function') disposeActiveGame();
  disposeActiveGame = null;
  activeGame = null;
  gameRoot.replaceChildren();
}

function showMenu() {
  disposeGame();
  gameScreen.hidden = true;
  menuScreen.hidden = false;
  if (window.location.hash) window.history.replaceState(null, '', window.location.pathname + window.location.search);
  window.scrollTo(0, 0);
}

function startActiveGame() {
  if (!activeGame) return;
  if (typeof disposeActiveGame === 'function') disposeActiveGame();
  gameRoot.replaceChildren();
  setHud({ status: 'GET READY', best: 0 });
  disposeActiveGame = activeGame.mount(gameRoot, { setHud }) || null;
  window.scrollTo(0, 0);
}

function openGame(id) {
  const game = getGame(id);
  if (!game) {
    showMenu();
    return;
  }
  disposeGame();
  activeGame = game;
  menuScreen.hidden = true;
  gameScreen.hidden = false;
  gameTitle.textContent = game.title;
  gameKicker.textContent = game.kicker;
  startActiveGame();
}

function route() {
  const match = window.location.hash.match(/^#game\/([a-z0-9-]+)$/i);
  if (match) openGame(match[1]);
  else showMenu();
}

backButton.addEventListener('click', () => { window.location.hash = ''; });
restartButton.addEventListener('click', startActiveGame);
window.addEventListener('hashchange', route);

renderMenu();
route();
