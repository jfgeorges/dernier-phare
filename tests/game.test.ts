import { expect, test } from 'vitest';
import { INK, RESTART_DELAY, START_LIVES } from '../src/constants';
import { GLYPH_BITMAPS, MESSAGES } from '../src/sprites';
import { createState, type GameState } from '../src/state';
import { update } from '../src/update';

const DT = 1 / 60;
const FIRE = new Set(['Space']);
const NOTHING = new Set<string>();

function run(state: GameState, keys: ReadonlySet<string>, seconds: number): void {
  for (let i = 0; i < Math.ceil(seconds / DT); i++) update(state, keys, DT);
}

function dropInk(state: GameState): void {
  const { x, y } = state.player;
  state.bullets.push({ x: x + 6, y, w: 3, h: 5, vy: INK.speed, owner: 'enemy' });
}

test('un jet d’encre coûte une vie, puis le joueur est protégé un instant', () => {
  const state = createState();
  dropInk(state);
  update(state, NOTHING, DT);
  expect(state.lives).toBe(START_LIVES - 1);
  dropInk(state);
  update(state, NOTHING, DT);
  expect(state.lives).toBe(START_LIVES - 1);
});

test('sans vie restante, la partie est perdue et tout se fige', () => {
  const state = createState();
  state.lives = 1;
  dropInk(state);
  update(state, NOTHING, DT);
  expect(state.phase).toBe('lost');
  const horde = structuredClone(state.horde);
  run(state, NOTHING, 2);
  expect(state.horde).toEqual(horde);
});

test('une créature qui atteint le bateau fait perdre la partie', () => {
  const state = createState();
  const [creature] = state.horde.creatures;
  if (!creature) throw new Error('horde vide');
  creature.y = state.player.y - creature.h;
  update(state, NOTHING, DT);
  expect(state.phase).toBe('lost');
});

test('on ne rejoue qu’après avoir relâché le tir', () => {
  const state = createState();
  state.phase = 'lost';
  state.score = 100;
  run(state, FIRE, 3);
  expect(state.phase).toBe('lost');
  run(state, NOTHING, RESTART_DELAY + 0.1);
  update(state, FIRE, DT);
  expect(state).toMatchObject({ phase: 'playing', score: 0, lives: START_LIVES });
});

test('seules les créatures à la voie libre crachent, sans dépasser la limite', () => {
  const state = createState();
  let seen = 0;
  for (let i = 0; i < 1200 && state.phase === 'playing'; i++) {
    const before = new Set(state.bullets);
    update(state, NOTHING, DT);
    const ink = state.bullets.filter((b) => b.owner === 'enemy');
    expect(ink.length).toBeLessThanOrEqual(INK.maxInFlight);
    for (const b of ink.filter((drop) => !before.has(drop))) {
      seen++;
      const below = state.horde.creatures.some(
        (c) => c.alive && c.y >= b.y && c.x < b.x + b.w && c.x + c.w > b.x,
      );
      expect(below).toBe(false);
    }
  }
  expect(seen).toBeGreaterThan(5);
});

test('même graine et mêmes touches : même partie', () => {
  const [a, b, other] = [createState(42), createState(42), createState(7)];
  for (const state of [a, b, other]) run(state, FIRE, 10);
  expect(a).toEqual(b);
  expect(a).not.toEqual(other);
});

test('chaque caractère affiché a son dessin', () => {
  for (const char of Object.values(MESSAGES).join('')) {
    const glyph = GLYPH_BITMAPS[char];
    expect(glyph, char).toHaveLength(6);
    expect(new Set(glyph?.map((line) => line.length)).size, char).toBe(1);
  }
});
