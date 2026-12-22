import { expect, test } from 'vitest';
import { findImpact } from '../src/collision';
import { INK, SHOT_SPEED } from '../src/constants';
import { createReefs, createState, type Bullet, type GameState, type Reef } from '../src/state';
import { update } from '../src/update';

const DT = 1 / 60;
const NOTHING = new Set<string>();
const solid = (reef: Reef) => reef.cells.filter(Boolean).length;

/** Un carré plein de 8 × 8, percé d'un couloir vertical de 4 pixels au milieu. */
function gappedReef(): Reef {
  return {
    x: 100,
    y: 200,
    w: 8,
    h: 8,
    cells: Array.from({ length: 64 }, (_, i) => i % 8 < 2 || i % 8 > 5),
  };
}

function shoot(state: GameState, x: number, owner: Bullet['owner']): void {
  const up = owner === 'player';
  state.bullets = [
    { x, y: up ? 276 : 240, w: up ? 2 : 3, h: up ? 6 : 5, vy: up ? -SHOT_SPEED : INK.speed, owner },
  ];
}

/** Avance jusqu'à la disparition du tir, sans que la horde ne s'en mêle. */
function settle(state: GameState): void {
  const [bullet] = state.bullets;
  for (let i = 0; i < 200 && bullet && state.bullets.includes(bullet); i++) {
    state.inkWait = 1;
    state.horde.wait = 1;
    update(state, NOTHING, DT);
  }
}

test('les récifs sont des rectangles pleins de données, dans la scène', () => {
  for (const reef of createReefs()) {
    expect(reef.cells).toHaveLength(reef.w * reef.h);
    expect(solid(reef)).toBeGreaterThan(200);
  }
});

test('un tir passe dans un trou sans rien toucher', () => {
  const reef = gappedReef();
  expect(findImpact(reef, { x: 103, y: 202, w: 2, h: 4 }, true)).toBeUndefined();
  expect(findImpact(reef, { x: 101, y: 202, w: 2, h: 4 }, true)).toBeDefined();
});

test('l’impact est le premier pixel rencontré selon le sens du tir', () => {
  const reef = gappedReef();
  const rect = { x: 100, y: 202, w: 2, h: 4 };
  expect(findImpact(reef, rect, true)?.y).toBe(205);
  expect(findImpact(reef, rect, false)?.y).toBe(202);
});

test.each(['player', 'enemy'] as const)(
  'un tir (%s) creuse un trou local et disparaît',
  (owner) => {
    const state = createState();
    const before = state.reefs.map(solid);
    shoot(state, 119, owner);
    settle(state);
    expect(state.bullets).toHaveLength(0);
    const lost = state.reefs.map((reef, i) => (before[i] ?? 0) - solid(reef));
    expect(lost[0]).toBe(0);
    expect(lost[1]).toBeGreaterThan(0);
    expect(lost[1]).toBeLessThan(30);
    expect(lost[2]).toBe(0);
  },
);

test('à force de tirer au même endroit, on perce le récif', () => {
  const state = createState();
  let shots = 0;
  while (state.score === 0 && shots < 20) {
    const target = state.horde.creatures.find((c) => c.kind === 'jellyfish');
    if (!target) throw new Error('aucune méduse');
    target.x = 114;
    shoot(state, 119, 'player');
    settle(state);
    shots++;
  }
  expect(shots).toBeGreaterThan(2);
  expect(shots).toBeLessThan(8);
});

test('une créature broie le récif qu’elle recouvre', () => {
  const state = createState();
  const [creature] = state.horde.creatures;
  const reef = state.reefs[0];
  if (!creature || !reef) throw new Error('état incomplet');
  const before = solid(reef);
  creature.x = reef.x + 6;
  creature.y = reef.y + 4;
  update(state, NOTHING, DT);
  expect(solid(reef)).toBeLessThan(before);
  expect(findImpact(reef, creature, true)).toBeUndefined();
});
