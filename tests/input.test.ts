import { expect, test } from 'vitest';
import { KeyMemory } from '../src/input';

test('un appui plus bref qu’un pas est vu une fois, et une seule', () => {
  const memory = new KeyMemory();
  memory.press('Space');
  memory.release('Space');
  expect(memory.keys.has('Space')).toBe(true);
  memory.endStep();
  expect(memory.keys.has('Space')).toBe(false);
});

test('une touche maintenue reste active d’un pas à l’autre', () => {
  const memory = new KeyMemory();
  memory.press('ArrowLeft');
  memory.endStep();
  expect(memory.keys.has('ArrowLeft')).toBe(true);
});

test('relâchée puis réenfoncée dans le même pas, la touche reste active', () => {
  const memory = new KeyMemory();
  memory.press('Space');
  memory.release('Space');
  memory.press('Space');
  memory.endStep();
  expect(memory.keys.has('Space')).toBe(true);
});
