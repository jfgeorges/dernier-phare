import { expect, test } from 'vitest';
import { createState, type GameState } from '../src/state';
import { update } from '../src/update';

const DT = 1 / 60;
const FIRE = new Set(['Space']);
const NOTHING = new Set<string>();
const shots = (state: GameState) => state.bullets.filter((b) => b.owner === 'player');

test('le tir part du centre du joueur et monte', () => {
  const state = createState();
  update(state, FIRE, DT);
  const [shot] = state.bullets;
  if (!shot) throw new Error('aucun tir créé');
  expect(shot.x + shot.w / 2).toBe(state.player.x + state.player.w / 2);

  const startY = shot.y;
  update(state, NOTHING, DT);
  expect(shot.y).toBeLessThan(startY);
});

test('touche maintenue : jamais plus d’un tir en vol', () => {
  const state = createState();
  for (let i = 0; i < 300; i++) {
    update(state, FIRE, DT);
    expect(shots(state).length).toBeLessThanOrEqual(1);
  }
});

test('un tir sorti de la scène disparaît, puis on peut tirer à nouveau', () => {
  const state = createState();
  update(state, FIRE, DT);
  for (let i = 0; i < 120; i++) update(state, NOTHING, DT);
  expect(shots(state)).toHaveLength(0);
  update(state, FIRE, DT);
  expect(shots(state)).toHaveLength(1);
});

test('le tir garde sa trajectoire quand le joueur se déplace', () => {
  const state = createState();
  update(state, FIRE, DT);
  const x = state.bullets[0]?.x;
  update(state, new Set(['ArrowRight']), DT);
  expect(state.bullets[0]?.x).toBe(x);
});
