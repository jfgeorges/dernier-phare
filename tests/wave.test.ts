import { expect, test } from 'vitest';
import { BOTTLE, GAME_WIDTH, HORDE, INTERMISSION_TIME, SHOT_SPEED } from '../src/constants';
import { BOTTLE_BITMAP } from '../src/sprites';
import { createHorde, createState, type GameState } from '../src/state';
import { difficulty, update } from '../src/update';

const DT = 1 / 60;
const NOTHING = new Set<string>();

function clearWave(state: GameState): void {
  for (const c of state.horde.creatures) c.alive = false;
  update(state, NOTHING, DT);
}

function bottleAt(state: GameState, x: number): void {
  state.bottle = { x, y: BOTTLE.y, w: BOTTLE.width, h: BOTTLE.height, vx: BOTTLE.speed };
}

test('une horde éliminée amène la vague suivante, sans perdre score ni vies', () => {
  const state = createState();
  state.score = 495;
  state.lives = 2;
  state.reefs[0]?.cells.fill(false);
  clearWave(state);
  expect(state).toMatchObject({
    phase: 'intermission',
    wave: 2,
    score: 495,
    lives: 2,
    bullets: [],
  });
  expect(state.horde.creatures.every((c) => c.alive)).toBe(true);
  expect(state.reefs[0]?.cells.some(Boolean)).toBe(true);
});

test('la horde attend la fin de la pause pour bouger', () => {
  const state = createState();
  clearWave(state);
  const horde = structuredClone(state.horde);
  for (let i = 0; i < 60; i++) update(state, NOTHING, DT);
  expect(state.phase).toBe('intermission');
  expect(state.horde).toEqual(horde);
  for (let i = 0; i < INTERMISSION_TIME * 60; i++) update(state, NOTHING, DT);
  expect(state.phase).toBe('playing');
});

test('la difficulté monte à chaque vague, puis se stabilise', () => {
  for (let wave = 1; wave < 40; wave++) {
    const [now, next] = [difficulty(wave), difficulty(wave + 1)];
    expect(next.beat).toBeLessThanOrEqual(now.beat);
    expect(next.ink).toBeLessThanOrEqual(now.ink);
    expect(next.maxInk).toBeGreaterThanOrEqual(now.maxInk);
  }
  expect(difficulty(2).beat).toBeLessThan(difficulty(1).beat);
  // Au plus vite, un battement dure encore plus d'un pas de simulation.
  expect(difficulty(100).beat * HORDE.fastestBeat).toBeGreaterThan(DT);
});

test('chaque formation tient dans la scène, sans chevauchement', () => {
  for (let wave = 1; wave <= 4; wave++) {
    const { creatures } = createHorde(wave);
    expect(creatures.length).toBeGreaterThan(15);
    for (const c of creatures) expect(c.x + c.w).toBeLessThanOrEqual(GAME_WIDTH - HORDE.margin);
    expect(new Set(creatures.map((c) => `${c.x},${c.y}`)).size).toBe(creatures.length);
  }
});

test('la bouteille apparaît, traverse la scène et disparaît', () => {
  const state = createState();
  state.bottleWait = 0;
  update(state, NOTHING, DT);
  expect(state.bottle).not.toBeNull();
  let steps = 0;
  while (state.bottle && steps < 1000) {
    state.inkWait = 1; // aucune encre : on observe seulement la bouteille
    update(state, NOTHING, DT);
    steps++;
  }
  expect(state.bottle).toBeNull();
  expect(steps * DT).toBeCloseTo((GAME_WIDTH + BOTTLE.width) / BOTTLE.speed, 0);
});

test('toucher la bouteille rapporte une des valeurs prévues et l’affiche un instant', () => {
  const state = createState();
  bottleAt(state, 100);
  state.bullets = [
    { x: 105, y: BOTTLE.y + BOTTLE.height, w: 2, h: 6, vy: -SHOT_SPEED, owner: 'player' },
  ];
  update(state, NOTHING, DT);
  expect(BOTTLE.values).toContain(state.score);
  expect(state.popup?.value).toBe(state.score);
  expect(state).toMatchObject({ bottle: null, bullets: [] });
  for (let i = 0; i <= BOTTLE.popupTime * 60; i++) update(state, NOTHING, DT);
  expect(state.popup).toBeNull();
});

test('le dessin de la bouteille a la taille de sa zone de collision', () => {
  expect(BOTTLE_BITMAP).toHaveLength(BOTTLE.height);
  for (const line of BOTTLE_BITMAP) expect(line).toHaveLength(BOTTLE.width);
});
