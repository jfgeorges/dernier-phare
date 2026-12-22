import { expect, test } from 'vitest';
import { createStepper, STEP } from '../src/loop';

function countSteps(frames: number[]): number {
  let steps = 0;
  const advance = createStepper(() => {
    steps++;
  });
  for (const elapsed of frames) advance(elapsed);
  return steps;
}

test.each([30, 60, 144])('une seconde à %i Hz simule environ 60 pas', (hz) => {
  const steps = countSteps(Array<number>(hz).fill(1000 / hz));
  // Les arrondis flottants peuvent laisser le dernier pas en attente.
  expect(steps).toBeGreaterThanOrEqual(59);
  expect(steps).toBeLessThanOrEqual(60);
});

test('une image en avance ne simule rien, le reste est conservé', () => {
  expect(countSteps([STEP * 0.6])).toBe(0);
  expect(countSteps([STEP * 0.6, STEP * 0.6])).toBe(1);
});

test('après une longue absence, le rattrapage est plafonné', () => {
  expect(countSteps([60_000])).toBeLessThanOrEqual(15);
});
