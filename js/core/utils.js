export function formatScore(value) {
  return String(Math.max(0, Math.floor(Number(value) || 0))).padStart(6, '0');
}

export function readBest(key) {
  try {
    return Number(localStorage.getItem(key)) || 0;
  } catch {
    return 0;
  }
}

export function writeBest(key, value) {
  try {
    const previous = readBest(key);
    if (value > previous) localStorage.setItem(key, String(value));
  } catch {
    return;
  }
}

export function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

export function createOverlay(title, description, buttonLabel, onStart) {
  const overlay = element('div', 'game-overlay');
  overlay.append(
    element('h2', '', title),
    element('p', '', description),
  );
  const button = element('button', 'primary-button', buttonLabel);
  button.type = 'button';
  button.addEventListener('click', onStart);
  overlay.append(button);
  return { overlay, button };
}

export function showOverlayScore(overlay, text) {
  const score = element('p', 'overlay-score', text);
  overlay.querySelector('p:not(.overlay-score)')?.before(score);
  return score;
}

export function createListenerScope() {
  const controller = new AbortController();
  return {
    on(target, type, listener, options = {}) {
      target.addEventListener(type, listener, { ...options, signal: controller.signal });
    },
    dispose() {
      controller.abort();
    },
  };
}

export function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    [result[index], result[randomIndex]] = [result[randomIndex], result[index]];
  }
  return result;
}
