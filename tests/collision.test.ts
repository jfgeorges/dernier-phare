import { expect, test } from 'vitest';
import { overlaps } from '../src/collision';
import { HORDE, POINTS, SHOT_SPEED } from '../src/constants';
import { createState, type Creature, type GameState, type Rect } from '../src/state';
import { update } from '../src/update';

const DT = 1 / 60;
const NOTHING = new Set<string>();
const box = (x: number, y: number): Rect => ({ x, y, w: 10, h: 10 });

/** Un état où ne reste qu'une créature, avec un tir placé sous elle à la distance voulue. */
function duel(gap: number): { state: GameState; target: Creature } {
  const state = createState();
  const target = state.horde.creatures[0];
  if (!target) throw new Error('horde vide');
  state.horde.creatures = [target];
  state.bullets = [
    { x: target.x + 5, y: target.y + target.h + gap, w: 2, h: 6, vy: -SHOT_SPEED, owner: 'player' },
  ];
  return { state, target };
}

test('deux rectangles se chevauchent, se frôlent ou sont séparés', () => {
  expect(overlaps(box(0, 0), box(9, 9))).toBe(true);
  expect(overlaps(box(0, 0), box(10, 0))).toBe(false);
  expect(overlaps(box(0, 0), box(0, 10))).toBe(false);
  expect(overlaps(box(0, 0), box(5, 30))).toBe(false);
});

test('un tir au but retire la créature et le tir, et marque les points', () => {
  const { state, target } = duel(1);
  update(state, NOTHING, DT);
  expect(target.alive).toBe(false);
  expect(state.bullets).toHaveLength(0);
  expect(state.score).toBe(POINTS[target.kind]);
});

test('une créature déjà touchée laisse passer les tirs', () => {
  const { state, target } = duel(1);
  target.alive = false;
  // Une survivante au loin : sans elle, la vague suivante commencerait aussitôt.
  state.horde.creatures.push({ ...target, x: target.x + 100, alive: true });
  update(state, NOTHING, DT);
  expect(state.bullets).toHaveLength(1);
  expect(state.score).toBe(0);
});

test('un tir ne touche qu’une créature à la fois', () => {
  const { state, target } = duel(1);
  state.horde.creatures.push({ ...target });
  update(state, NOTHING, DT);
  expect(state.horde.creatures.filter((c) => c.alive)).toHaveLength(1);
});

test('un tir ne traverse pas une horde qui descend au même instant', () => {
  for (const lifted of [true, false]) {
    for (let gap = 0; gap <= HORDE.descent; gap++) {
      const { state, target } = duel(gap);
      target.x = HORDE.margin;
      target.lifted = lifted;
      state.bullets.forEach((b) => (b.x = target.x + 5));
      state.horde.direction = -1; // bloquée par le bord gauche : elle va descendre
      state.horde.wait = 0;
      for (let i = 0; i < 5; i++) update(state, NOTHING, DT);
      expect(target.alive, `écart ${gap}`).toBe(false);
    }
  }
});
