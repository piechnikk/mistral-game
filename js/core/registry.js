const games = new Map();

export function registerGame(definition) {
  if (!definition?.id || typeof definition.mount !== 'function') {
    throw new Error('Każda gra potrzebuje id i funkcji mount.');
  }
  if (games.has(definition.id)) {
    throw new Error(`Gra o id "${definition.id}" jest już zarejestrowana.`);
  }

  games.set(definition.id, Object.freeze({
    players: 1,
    kicker: 'ARCADE MODE',
    ...definition,
  }));
}

export function listGames() {
  return [...games.values()];
}

export function getGame(id) {
  return games.get(id);
}
