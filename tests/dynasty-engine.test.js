import test from 'node:test';
import assert from 'node:assert/strict';
import { DECISIONS, RALLY_COST, RALLY_RESTORE, TOTAL_ROUNDS, chooseOption, createDynastyState, rally } from '../js/games/dynasty-engine.js';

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

test('campaign has twelve decisions and crisis rounds', () => {
  assert.equal(TOTAL_ROUNDS, 12);
  assert.equal(DECISIONS.length, 12);
  const state = { ...createDynastyState(() => 0), round: 2 };
  const next = chooseOption(state, 'left', () => 0);
  assert.equal(next.round, 3);
  assert.equal(next.decision.crisis, true);
});

test('rally restores the lowest resource once for a score cost', () => {
  const state = {
    ...createDynastyState(() => 0),
    resources: { people: 20, treasury: 60, army: 60, faith: 60 },
    score: 100,
  };
  const next = rally(state);
  assert.equal(next.resources.people, 20 + RALLY_RESTORE);
  assert.equal(next.score, 100 - RALLY_COST);
  assert.equal(next.rallyUsed, true);
  assert.equal(rally(next), next);
});

test('balanced decisions build a scoring streak', () => {
  const state = createDynastyState(() => 0);
  const next = chooseOption(state, 'left', () => 0);
  assert.equal(next.streak, 1);
  assert.ok(next.score >= 15);
});
