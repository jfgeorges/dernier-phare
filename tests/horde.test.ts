import { expect, test } from 'vitest';
import { CREATURE_HEIGHT, CREATURE_WIDTH, GAME_WIDTH, HORDE } from '../src/constants';
import { CREATURE_BITMAPS } from '../src/sprites';
import { createState, type GameState } from '../src/state';
import { beatDuration, update } from '../src/update';

const DT = 1 / 60;
const NOTHING = new Set<string>();

function nextBeat(state: GameState): void {
  state.horde.wait = 0;
  update(state, NOTHING, DT);
}

const positions = (state: GameState) => state.horde.creatures.map(({ x, y }) => ({ x, y }));

test('la horde reste immobile entre deux battements', () => {
  const state = createState();
  const before = positions(state);
  update(state, NOTHING, DT);
  expect(positions(state)).toEqual(before);
});

test('à chaque battement, toute la horde avance du même pas', () => {
  const state = createState();
  const before = positions(state);
  nextBeat(state);
  expect(positions(state).map((p) => p.x)).toEqual(before.map((p) => p.x + HORDE.sidestep));
});

test('la houle se compense tous les deux battements', () => {
  const state = createState();
  const before = positions(state);
  nextBeat(state);
  expect(positions(state).map((p) => p.y)).not.toEqual(before.map((p) => p.y));
  nextBeat(state);
  expect(positions(state).map((p) => p.y)).toEqual(before.map((p) => p.y));
});

test('au bord, la horde descend et fait demi-tour sans jamais sortir', () => {
  const state = createState();
  const averageY = () =>
    positions(state).reduce((sum, p) => sum + p.y, 0) / state.horde.creatures.length;
  let turns = 0;
  for (let i = 0; i < 100; i++) {
    const { direction } = state.horde;
    const y = averageY();
    nextBeat(state);
    if (state.horde.direction !== direction) {
      turns++;
      expect(averageY() - y).toBeGreaterThan(HORDE.descent - HORDE.swell - 0.01);
    }
    for (const c of state.horde.creatures) {
      expect(c.x).toBeGreaterThanOrEqual(HORDE.margin);
      expect(c.x + c.w).toBeLessThanOrEqual(GAME_WIDTH - HORDE.margin);
    }
  }
  expect(turns).toBeGreaterThan(1);
});

test('moins il reste de créatures, plus la cadence est rapide', () => {
  expect(beatDuration(24, 24)).toBeCloseTo(HORDE.slowestBeat);
  expect(beatDuration(12, 24)).toBeLessThan(beatDuration(24, 24));
  expect(beatDuration(1, 24)).toBeGreaterThanOrEqual(HORDE.fastestBeat);
});

test('chaque dessin a exactement la taille de sa zone de collision', () => {
  for (const bitmap of Object.values(CREATURE_BITMAPS).flat()) {
    expect(bitmap).toHaveLength(CREATURE_HEIGHT);
    for (const line of bitmap) expect(line).toHaveLength(CREATURE_WIDTH);
  }
});
