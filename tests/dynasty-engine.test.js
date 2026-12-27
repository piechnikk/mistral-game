import test from 'node:test';
import assert from 'node:assert/strict';
import { TOTAL_ROUNDS, chooseOption, createDynastyState } from '../js/games/dynasty-engine.js';

test('dynasty starts with balanced resources', () => {
  const state = createDynastyState(() => 0);
  assert.deepEqual(state.resources, { people: 60, treasury: 60, army: 60, faith: 60 });
  assert.equal(state.round, 0);
  assert.equal(state.status, 'playing');
});

test('choosing an option applies effects and advances the round', () => {
  const state = createDynastyState(() => 0);
  const next = chooseOption(state, 'left', () => 0);
  assert.equal(next.round, 1);
  assert.equal(next.resources.people, 75);
  assert.equal(next.resources.treasury, 50);
  assert.ok(next.score > state.score);
  assert.equal(state.round, 0);
});

test('a resource reaching zero ends the dynasty', () => {
  const state = {
    ...createDynastyState(() => 0),
    resources: { people: 5, treasury: 60, army: 60, faith: 60 },
  };
  const next = chooseOption(state, 'right', () => 0);
  assert.equal(next.resources.people, 0);
  assert.equal(next.status, 'lost');
});

test('surviving the final round wins the game', () => {
  const state = {
    ...createDynastyState(() => 0),
    round: TOTAL_ROUNDS - 1,
    resources: { people: 50, treasury: 50, army: 50, faith: 50 },
  };
  const next = chooseOption(state, 'left', () => 0);
  assert.equal(next.round, TOTAL_ROUNDS);
  assert.equal(next.status, 'won');
});

test('unknown choices are rejected', () => {
  assert.throws(() => chooseOption(createDynastyState(() => 0), 'up'), /Nieznana opcja/);
});
