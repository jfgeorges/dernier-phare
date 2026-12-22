import { expect, test } from 'vitest';
import { GAME_WIDTH, PLAYER_SPEED } from '../src/constants';
import { createState } from '../src/state';
import { update } from '../src/update';

test('le joueur se déplace selon sa vitesse', () => {
  const state = createState();
  const start = state.player.x;
  update(state, new Set(['ArrowRight']), 0.5);
  expect(state.player.x).toBe(start + PLAYER_SPEED * 0.5);
});

test('sans touche, ou avec les deux, le joueur reste immobile', () => {
  const state = createState();
  const start = state.player.x;
  update(state, new Set(), 0.5);
  update(state, new Set(['ArrowLeft', 'ArrowRight']), 0.5);
  expect(state.player.x).toBe(start);
});

test('le joueur ne sort jamais de la scène', () => {
  const state = createState();
  update(state, new Set(['ArrowLeft']), 10);
  expect(state.player.x).toBe(0);
  update(state, new Set(['ArrowRight']), 10);
  expect(state.player.x).toBe(GAME_WIDTH - state.player.w);
});
