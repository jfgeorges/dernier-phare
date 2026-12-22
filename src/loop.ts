/** Une tranche de simulation, en millisecondes. */
export const STEP = 1000 / 60;
/** Temps maximal rattrapé en une image, par exemple au retour d'un onglet caché. */
const MAX_ELAPSED = 250;

/** Découpe le temps réel en pas identiques. Séparé du navigateur pour être testable. */
export function createStepper(update: (dt: number) => void): (elapsed: number) => void {
  let acc = 0; // temps réel pas encore simulé
  return (elapsed) => {
    acc += Math.min(elapsed, MAX_ELAPSED);
    while (acc >= STEP) {
      update(STEP / 1000);
      acc -= STEP;
    }
  };
}

export function startLoop(update: (dt: number) => void, render: () => void): void {
  const advance = createStepper(update);
  let last: number | undefined;

  function frame(now: number): void {
    advance(now - (last ?? now));
    last = now;
    render();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
