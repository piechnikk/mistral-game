export const FLAP_WIDTH = 360;
export const FLAP_HEIGHT = 440;
export const PIPE_WIDTH = 70;
export const PIPE_GAP = 150;

const GRAVITY = 900;
const FLAP_VELOCITY = -300;
const PIPE_SPEED = 150;
const BIRD_RADIUS = 12;

function copyState(state) {
  return {
    ...state,
    bird: { ...state.bird },
    pipes: state.pipes.map((pipe) => ({ ...pipe })),
  };
}

export function createFlapState() {
  return {
    bird: { x: 80, y: 220, velocity: 0, radius: BIRD_RADIUS },
    pipes: [],
    score: 0,
    status: 'ready',
    spawnIn: 0.8,
  };
}

export function flap(state) {
  if (state.status === 'over') return state;
  const result = copyState(state);
  result.status = 'playing';
  result.bird.velocity = FLAP_VELOCITY;
  return result;
}

function hitsPipe(bird, pipe) {
  const withinX = bird.x + bird.radius > pipe.x && bird.x - bird.radius < pipe.x + PIPE_WIDTH;
  const gapTop = pipe.gapY - PIPE_GAP / 2;
  const gapBottom = pipe.gapY + PIPE_GAP / 2;
  return withinX && (bird.y - bird.radius < gapTop || bird.y + bird.radius > gapBottom);
}

export function stepFlap(state, delta, random = Math.random) {
  if (state.status !== 'playing') return state;
  const result = copyState(state);
  const step = Math.min(Math.max(delta, 0), 0.032);

  result.bird.velocity += GRAVITY * step;
  result.bird.y += result.bird.velocity * step;
  result.pipes.forEach((pipe) => { pipe.x -= PIPE_SPEED * step; });
  result.pipes = result.pipes.filter((pipe) => pipe.x + PIPE_WIDTH > 0);
  result.spawnIn -= step;

  if (result.spawnIn <= 0) {
    result.pipes.push({ x: FLAP_WIDTH + 30, gapY: 100 + random() * (FLAP_HEIGHT - 200), scored: false });
    result.spawnIn = 1.8;
  }

  result.pipes.forEach((pipe) => {
    if (!pipe.scored && pipe.x + PIPE_WIDTH < result.bird.x) {
      pipe.scored = true;
      result.score += 1;
    }
  });

  const hitFloor = result.bird.y + result.bird.radius >= FLAP_HEIGHT;
  const hitCeiling = result.bird.y - result.bird.radius <= 0;
  if (hitFloor || hitCeiling || result.pipes.some((pipe) => hitsPipe(result.bird, pipe))) {
    result.status = 'over';
  }
  return result;
}
