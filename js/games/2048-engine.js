export const BOARD_SIZE = 4;

const DIRECTIONS = new Set(['left', 'right', 'up', 'down']);

export function createEmptyBoard() {
  return Array.from({ length: BOARD_SIZE }, () => Array(BOARD_SIZE).fill(0));
}

function cloneBoard(board) {
  return board.map((row) => [...row]);
}

function boardsEqual(first, second) {
  return first.every((row, y) => row.every((value, x) => value === second[y][x]));
}

function getLine(board, direction, index) {
  if (direction === 'left') return [...board[index]];
  if (direction === 'right') return [...board[index]].reverse();
  if (direction === 'up') return Array.from({ length: BOARD_SIZE }, (_, y) => board[y][index]);
  return Array.from({ length: BOARD_SIZE }, (_, offset) => board[BOARD_SIZE - 1 - offset][index]);
}

function setLine(board, direction, index, line) {
  if (direction === 'left') {
    board[index] = [...line];
    return;
  }
  if (direction === 'right') {
    board[index] = [...line].reverse();
    return;
  }
  line.forEach((value, offset) => {
    const y = direction === 'up' ? offset : BOARD_SIZE - 1 - offset;
    board[y][index] = value;
  });
}

function compressAndMerge(line) {
  const values = line.filter(Boolean);
  const result = [];
  let score = 0;

  for (let index = 0; index < values.length; index += 1) {
    if (values[index] === values[index + 1]) {
      const value = values[index] * 2;
      result.push(value);
      score += value;
      index += 1;
    } else {
      result.push(values[index]);
    }
  }

  while (result.length < BOARD_SIZE) result.push(0);
  return { line: result, score };
}

export function addRandomTile(board, random = Math.random) {
  const result = cloneBoard(board);
  const emptyCells = [];
  result.forEach((row, y) => row.forEach((value, x) => {
    if (value === 0) emptyCells.push({ x, y });
  }));
  if (emptyCells.length === 0) return result;

  const cell = emptyCells[Math.floor(random() * emptyCells.length)];
  result[cell.y][cell.x] = random() < 0.9 ? 2 : 4;
  return result;
}

export function createInitialBoard(random = Math.random) {
  return addRandomTile(addRandomTile(createEmptyBoard(), random), random);
}

export function move(board, direction) {
  if (!DIRECTIONS.has(direction)) throw new Error(`Nieznany kierunek: ${direction}`);

  const result = createEmptyBoard();
  let score = 0;
  for (let index = 0; index < BOARD_SIZE; index += 1) {
    const transformed = compressAndMerge(getLine(board, direction, index));
    setLine(result, direction, index, transformed.line);
    score += transformed.score;
  }

  return { board: result, score, moved: !boardsEqual(board, result) };
}

export function hasMoves(board) {
  for (let y = 0; y < BOARD_SIZE; y += 1) {
    for (let x = 0; x < BOARD_SIZE; x += 1) {
      if (board[y][x] === 0) return true;
      if (x + 1 < BOARD_SIZE && board[y][x] === board[y][x + 1]) return true;
      if (y + 1 < BOARD_SIZE && board[y][x] === board[y + 1][x]) return true;
    }
  }
  return false;
}
