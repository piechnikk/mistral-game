import test from 'node:test';
import assert from 'node:assert/strict';
import {
  addRandomTile,
  createEmptyBoard,
  createInitialBoard,
  hasMoves,
  move,
} from '../js/games/2048-engine.js';

test('move left merges each pair once and calculates score', () => {
  const board = [
    [2, 2, 2, 2],
    [4, 4, 8, 0],
    [0, 0, 0, 0],
    [2, 0, 2, 4],
  ];
  const result = move(board, 'left');
  assert.deepEqual(result.board[0], [4, 4, 0, 0]);
  assert.deepEqual(result.board[1], [8, 8, 0, 0]);
  assert.deepEqual(result.board[3], [4, 4, 0, 0]);
  assert.equal(result.score, 20);
  assert.equal(result.moved, true);
  assert.deepEqual(board[0], [2, 2, 2, 2]);
});

test('move right preserves direction and scoring', () => {
  const result = move([[2, 2, 4, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], 'right');
  assert.deepEqual(result.board[0], [0, 0, 4, 4]);
  assert.equal(result.score, 4);
});

test('vertical moves compress and merge columns', () => {
  const board = [
    [2, 0, 0, 0],
    [2, 0, 0, 0],
    [4, 0, 0, 0],
    [4, 0, 0, 0],
  ];
  assert.deepEqual(move(board, 'up').board.map((row) => row[0]), [4, 8, 0, 0]);
  assert.deepEqual(move(board, 'down').board.map((row) => row[0]), [0, 0, 4, 8]);
});

test('random tiles are added without mutating the board', () => {
  const board = createEmptyBoard();
  const values = [0, 0.95];
  const result = addRandomTile(board, () => values.shift());
  assert.equal(result[0][0], 4);
  assert.equal(result.flat().filter(Boolean).length, 1);
  assert.equal(board.flat().filter(Boolean).length, 0);

  const initial = createInitialBoard(() => 0);
  assert.equal(initial.flat().filter(Boolean).length, 2);
  assert.ok(initial.flat().filter(Boolean).every((value) => value === 2));
});

test('hasMoves detects empty cells and available merges', () => {
  assert.equal(hasMoves(createEmptyBoard()), true);
  assert.equal(hasMoves([
    [2, 4, 2, 4],
    [4, 2, 4, 2],
    [2, 4, 2, 4],
    [4, 2, 4, 2],
  ]), false);
  assert.equal(hasMoves([
    [2, 2, 4, 8],
    [4, 8, 16, 32],
    [8, 16, 32, 64],
    [16, 32, 64, 128],
  ]), true);
});

test('move rejects unknown directions', () => {
  assert.throws(() => move(createEmptyBoard(), 'diagonal'), /Nieznany kierunek/);
});
