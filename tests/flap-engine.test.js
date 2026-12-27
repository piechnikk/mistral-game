import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlapState, flap, stepFlap } from '../js/games/flap-engine.js';

test('flap starts the run and gives an upward impulse', () => {
  const state = createFlapState();
  const next = flap(state);
  assert.equal(next.status, 'playing');
  assert.ok(next.bird.velocity < 0);
  assert.equal(state.status, 'ready');
});

test('gravity changes the bird velocity', () => {
  const state = flap(createFlapState());
  const next = stepFlap(state, 0.016, () => 0.5);
  assert.ok(next.bird.velocity > state.bird.velocity);
});

test('hitting the floor ends the run', () => {
  const state = {
    ...createFlapState(),
    status: 'playing',
    bird: { x: 80, y: 430, velocity: 300, radius: 12 },
    spawnIn: 999,
  };
  assert.equal(stepFlap(state, 0.016).status, 'over');
});

test('hitting a pipe outside its gap ends the run', () => {
  const state = {
    ...createFlapState(),
    status: 'playing',
    bird: { x: 80, y: 100, velocity: 0, radius: 12 },
    pipes: [{ x: 70, gapY: 300, scored: false }],
    spawnIn: 999,
  };
  assert.equal(stepFlap(state, 0.016).status, 'over');
});

test('passing a pipe awards one point', () => {
  const state = {
    ...createFlapState(),
    status: 'playing',
    pipes: [{ x: 0, gapY: 220, scored: false }],
    spawnIn: 999,
  };
  const next = stepFlap(state, 0.016, () => 0.5);
  assert.equal(next.score, 1);
  assert.equal(next.pipes[0].scored, true);
});

test('pipes spawn with a random gap position', () => {
  const state = { ...flap(createFlapState()), spawnIn: 0 };
  const next = stepFlap(state, 0.016, () => 0.5);
  assert.equal(next.pipes.length, 1);
  assert.equal(next.pipes[0].gapY, 220);
});
