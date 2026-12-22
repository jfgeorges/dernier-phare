const KEY = 'dernier-phare:record';

/** Lit le record. Vaut 0 si rien n'est enregistré, si c'est illisible ou si l'accès est bloqué. */
export function loadBest(): number {
  try {
    const best = Number(localStorage.getItem(KEY));
    return Number.isSafeInteger(best) && best > 0 ? best : 0;
  } catch {
    return 0;
  }
}

export function saveBest(best: number): void {
  try {
    localStorage.setItem(KEY, best.toString());
  } catch {
    // Navigation privée ou stockage plein : le record ne vaut que pour cette session.
  }
}
