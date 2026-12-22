import { afterEach, expect, test, vi } from 'vitest';
import { createState, type GameState } from '../src/state';
import { loadBest, saveBest } from '../src/storage';
import { pause, togglePause, update } from '../src/update';

const DT = 1 / 60;
const FIRE = new Set(['Space']);
const NOTHING = new Set<string>();

afterEach(() => {
  vi.unstubAllGlobals();
});

function clearWave(state: GameState): void {
  for (const c of state.horde.creatures) c.alive = false;
  update(state, NOTHING, DT);
}

test('au menu, rien ne bouge avant le premier tir', () => {
  const state = createState(1, 'menu');
  const horde = structuredClone(state.horde);
  for (let i = 0; i < 120; i++) update(state, NOTHING, DT);
  expect(state).toMatchObject({ phase: 'menu', horde });
  update(state, FIRE, DT);
  expect(state.phase).toBe('playing');
});

test('la pause fige tout, puis rend la partie intacte', () => {
  const state = createState();
  for (let i = 0; i < 90; i++) update(state, FIRE, DT);
  const before = structuredClone(state);
  togglePause(state);
  for (let i = 0; i < 300; i++) update(state, NOTHING, DT);
  togglePause(state);
  expect(state).toEqual({ ...before, events: [] });
});

test('la pause retrouve l’entre-deux-vagues, même demandée deux fois', () => {
  const state = createState();
  clearWave(state);
  pause(state);
  pause(state);
  expect(state.phase).toBe('paused');
  update(state, FIRE, DT);
  expect(state.phase).toBe('intermission');
});

test.each(['menu', 'lost'] as const)('pas de pause possible en phase %s', (phase) => {
  const state = createState(1, phase);
  togglePause(state);
  expect(state.phase).toBe(phase);
});

test('le record suit le score et survit à une nouvelle partie', () => {
  const state = createState();
  state.best = 20;
  const target = state.horde.creatures.find((c) => c.kind === 'angler');
  if (!target) throw new Error('aucune baudroie');
  state.bullets = [{ x: target.x + 5, y: target.y + 4, w: 2, h: 6, vy: -240, owner: 'player' }];
  update(state, NOTHING, DT);
  expect(state).toMatchObject({ score: 40, best: 40 });

  state.phase = 'lost';
  state.restartWait = 0;
  update(state, FIRE, DT);
  expect(state).toMatchObject({ phase: 'playing', score: 0, best: 40 });
});

test('les événements ne durent qu’un pas', () => {
  const state = createState();
  update(state, FIRE, DT);
  expect(state.events).toEqual(['shot']);
  update(state, NOTHING, DT);
  expect(state.events).toEqual([]);
  clearWave(state);
  expect(state.events).toEqual(['wave']);
  state.phase = 'playing';
  state.lives = 0;
  update(state, NOTHING, DT);
  expect(state.events).toEqual(['lost']);
});

test('le record est relu, et une valeur illisible vaut 0', () => {
  const data = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => data.set(key, value),
  });
  expect(loadBest()).toBe(0);
  saveBest(1250);
  expect(loadBest()).toBe(1250);
  for (const key of data.keys()) data.set(key, 'n’importe quoi');
  expect(loadBest()).toBe(0);
});

test('un stockage bloqué ne fait pas planter le jeu', () => {
  const blocked = () => {
    throw new Error('accès refusé');
  };
  vi.stubGlobal('localStorage', { getItem: blocked, setItem: blocked });
  expect(loadBest()).toBe(0);
  expect(() => {
    saveBest(10);
  }).not.toThrow();
});
