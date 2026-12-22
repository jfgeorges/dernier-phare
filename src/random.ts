/** Tire un nombre entre 0 (inclus) et 1 (exclu), et fait avancer la graine. */
export function nextRandom(state: { seed: number }): number {
  state.seed = (state.seed * 1664525 + 1013904223) % 2 ** 32;
  return state.seed / 2 ** 32;
}
