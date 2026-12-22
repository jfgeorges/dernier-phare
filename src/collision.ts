import type { Rect, Reef } from './state';

/** Vrai si les deux rectangles se chevauchent. Se toucher par le bord ne compte pas. */
export function overlaps(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export interface Point {
  x: number;
  y: number;
}

/**
 * Premier pixel solide du récif rencontré par `rect`, ou `undefined`.
 * On compare les positions arrondies, donc exactement les pixels visibles à l'écran.
 */
export function findImpact(reef: Reef, rect: Rect, movingUp: boolean): Point | undefined {
  if (!overlaps(reef, rect)) return undefined; // test rapide avant le test fin
  let impact: Point | undefined;
  forEachCell(reef, rect, (index, x, y) => {
    if (!reef.cells[index]) return;
    const closer = !impact || (movingUp ? y > impact.y : y < impact.y);
    if (closer) impact = { x, y };
  });
  return impact;
}

/** Creuse un trou rond dans le récif. */
export function carve(reef: Reef, center: Point, radius: number): void {
  const size = radius * 2 + 1;
  const area = { x: center.x - radius, y: center.y - radius, w: size, h: size };
  forEachCell(reef, area, (index, x, y) => {
    if ((x - center.x) ** 2 + (y - center.y) ** 2 <= radius ** 2) reef.cells[index] = false;
  });
}

/** Efface tous les pixels du récif recouverts par `rect`. */
export function erase(reef: Reef, rect: Rect): void {
  forEachCell(reef, rect, (index) => {
    reef.cells[index] = false;
  });
}

/** Parcourt les pixels du récif situés sous `rect`, en coordonnées de la scène. */
function forEachCell(
  reef: Reef,
  rect: Rect,
  visit: (index: number, x: number, y: number) => void,
): void {
  const left = Math.max(reef.x, Math.round(rect.x));
  const right = Math.min(reef.x + reef.w, Math.round(rect.x) + rect.w);
  const top = Math.max(reef.y, Math.round(rect.y));
  const bottom = Math.min(reef.y + reef.h, Math.round(rect.y) + rect.h);
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) visit((y - reef.y) * reef.w + x - reef.x, x, y);
  }
}
