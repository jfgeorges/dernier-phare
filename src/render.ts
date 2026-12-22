import { COLORS, GAME_HEIGHT, GAME_WIDTH, POINTS } from './constants';
import {
  BOTTLE_BITMAP,
  CREATURE_BITMAPS,
  GLYPH_BITMAPS,
  LANTERN_BITMAP,
  MESSAGES,
  type Bitmap,
} from './sprites';
import type { CreatureKind, GameState } from './state';

type Poses = readonly [HTMLCanvasElement, HTMLCanvasElement];
export interface Sprites {
  creatures: Record<CreatureKind, Poses>;
  glyphs: Map<string, HTMLCanvasElement>;
  lantern: HTMLCanvasElement;
  bottle: HTMLCanvasElement;
}

/** Peint chaque dessin une seule fois, au chargement ; ensuite on ne fait que la copier. */
export function createSprites(): Sprites {
  const poses = (kind: CreatureKind): Poses => {
    const [up, down] = CREATURE_BITMAPS[kind];
    return [paintBitmap(up, COLORS[kind]), paintBitmap(down, COLORS[kind])];
  };
  return {
    creatures: { angler: poses('angler'), ray: poses('ray'), jellyfish: poses('jellyfish') },
    glyphs: new Map(
      Object.entries(GLYPH_BITMAPS).map(([char, bitmap]) => [
        char,
        paintBitmap(bitmap, COLORS.text),
      ]),
    ),
    lantern: paintBitmap(LANTERN_BITMAP, COLORS.lamp),
    bottle: paintBitmap(BOTTLE_BITMAP, COLORS.bottle),
  };
}

function paintBitmap(bitmap: Bitmap, color: string): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = bitmap[0]?.length ?? 0;
  canvas.height = bitmap.length;
  const ctx = getContext(canvas);
  ctx.fillStyle = color;
  bitmap.forEach((line, y) => {
    Array.from(line).forEach((pixel, x) => {
      if (pixel === '#') ctx.fillRect(x, y, 1, 1);
    });
  });
  return canvas;
}

function getContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D indisponible dans ce navigateur.');
  return ctx;
}

/** Fixe la résolution logique du canvas et renvoie de quoi dessiner dedans. */
export function setupCanvas(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  canvas.width = GAME_WIDTH;
  canvas.height = GAME_HEIGHT;

  const ctx = getContext(canvas);
  ctx.imageSmoothingEnabled = false;
  return ctx;
}

/** Agrandit le canvas du plus grand facteur entier, compté en pixels physiques de l'écran. */
export function fitCanvas(canvas: HTMLCanvasElement, stage: HTMLElement): void {
  const dpr = window.devicePixelRatio;
  // La taille de `stage` vient de la grille CSS, jamais du canvas qu'il contient.
  const { clientWidth, clientHeight } = stage;
  const scale = Math.floor(
    Math.min((clientWidth * dpr) / GAME_WIDTH, (clientHeight * dpr) / GAME_HEIGHT),
  );
  const cssScale = Math.max(1, scale) / dpr;
  canvas.style.width = `${GAME_WIDTH * cssScale}px`;
  canvas.style.height = `${GAME_HEIGHT * cssScale}px`;
}

export function render(ctx: CanvasRenderingContext2D, state: GameState, sprites: Sprites): void {
  ctx.fillStyle = COLORS.sea;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  if (state.phase === 'menu') {
    drawMenu(ctx, state, sprites);
    return;
  }
  drawReefs(ctx, state);
  drawHorde(ctx, state, sprites);
  drawBottle(ctx, state, sprites);
  drawBullets(ctx, state);
  drawPlayer(ctx, state);
  if (state.phase === 'intermission') drawCentered(ctx, sprites, waveTitle(state), 150, 3);
  if (state.phase === 'paused') {
    drawOverlay(ctx, sprites, MESSAGES.paused, MESSAGES.resume);
  }
  if (state.phase === 'lost') {
    drawOverlay(ctx, sprites, MESSAGES.lost, MESSAGES.restart);
    const isNewBest = state.score > 0 && state.score === state.best;
    drawCentered(ctx, sprites, isNewBest ? MESSAGES.newBest : bestText(state), 184);
  }
  drawStatus(ctx, state, sprites); // après le voile de fin, pour que le score reste lisible
}

function waveTitle({ wave }: GameState): string {
  return `${MESSAGES.wave} ${wave}`;
}

function drawBottle(
  ctx: CanvasRenderingContext2D,
  { bottle, popup }: GameState,
  sprites: Sprites,
): void {
  if (bottle) ctx.drawImage(sprites.bottle, Math.round(bottle.x), bottle.y);
  if (!popup) return;
  const text = popup.value.toString();
  const maxX = GAME_WIDTH - textWidth(sprites, text) - 2;
  drawText(ctx, sprites, text, Math.max(2, Math.min(maxX, Math.round(popup.x))), popup.y);
}

/** Score à gauche, vague au centre, une lanterne par vie à droite. */
function drawStatus(ctx: CanvasRenderingContext2D, state: GameState, sprites: Sprites): void {
  drawText(ctx, sprites, state.score.toString().padStart(5, '0'), 8, 8);
  drawCentered(ctx, sprites, waveTitle(state), 8);
  for (let i = 1; i <= state.lives; i++) {
    ctx.drawImage(sprites.lantern, GAME_WIDTH - 5 - i * 8, 8);
  }
}

/** Écran titre : le barème sert aussi à présenter les créatures. */
function drawMenu(ctx: CanvasRenderingContext2D, state: GameState, sprites: Sprites): void {
  drawCentered(ctx, sprites, MESSAGES.title, 60, 3);
  const kinds: CreatureKind[] = ['angler', 'ray', 'jellyfish'];
  kinds.forEach((kind, i) => {
    const y = 120 + i * 20;
    ctx.drawImage(sprites.creatures[kind][0], 100, y);
    drawText(ctx, sprites, POINTS[kind].toString(), 126, y + 2);
  });
  drawCentered(ctx, sprites, bestText(state), 196);
  drawCentered(ctx, sprites, MESSAGES.start, 226);
  drawCentered(ctx, sprites, MESSAGES.pauseHint, 242);
  drawPlayer(ctx, state);
}

function bestText({ best }: GameState): string {
  return `${MESSAGES.best} ${best.toString().padStart(5, '0')}`;
}

/** Assombrit la scène, puis affiche un titre et une consigne. */
function drawOverlay(
  ctx: CanvasRenderingContext2D,
  sprites: Sprites,
  title: string,
  hint: string,
): void {
  ctx.fillStyle = COLORS.veil;
  ctx.fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
  drawCentered(ctx, sprites, title, 130, 3);
  drawCentered(ctx, sprites, hint, 164);
}

function drawCentered(
  ctx: CanvasRenderingContext2D,
  sprites: Sprites,
  text: string,
  y: number,
  scale = 1,
): void {
  const x = Math.round((GAME_WIDTH - textWidth(sprites, text) * scale) / 2);
  drawText(ctx, sprites, text, x, y, scale);
}

function textWidth({ glyphs }: Sprites, text: string): number {
  return Array.from(text).reduce((width, char) => width + (glyphs.get(char)?.width ?? 0) + 2, -2);
}

function drawText(
  ctx: CanvasRenderingContext2D,
  { glyphs }: Sprites,
  text: string,
  x: number,
  y: number,
  scale = 1,
): void {
  for (const char of text) {
    const glyph = glyphs.get(char);
    if (!glyph) continue;
    ctx.drawImage(glyph, x, y, glyph.width * scale, glyph.height * scale);
    x += (glyph.width + 2) * scale;
  }
}

function drawReefs(ctx: CanvasRenderingContext2D, { reefs }: GameState): void {
  ctx.fillStyle = COLORS.coral;
  for (const { x, y, w, cells } of reefs) {
    cells.forEach((solid, i) => {
      if (solid) ctx.fillRect(x + (i % w), y + Math.floor(i / w), 1, 1);
    });
  }
}

function drawHorde(ctx: CanvasRenderingContext2D, { horde }: GameState, sprites: Sprites): void {
  for (const c of horde.creatures) {
    if (c.alive) ctx.drawImage(sprites.creatures[c.kind][c.lifted ? 0 : 1], c.x, c.y);
  }
}

function drawBullets(ctx: CanvasRenderingContext2D, { bullets }: GameState): void {
  for (const b of bullets) {
    ctx.fillStyle = b.owner === 'player' ? COLORS.shot : COLORS.ink;
    ctx.fillRect(Math.round(b.x), Math.round(b.y), b.w, b.h);
  }
}

/** Le bateau-phare : une coque et une lampe. */
function drawPlayer(ctx: CanvasRenderingContext2D, { player, shield }: GameState): void {
  if (Math.floor(shield * 10) % 2 === 1) return; // clignote tant qu'il est protégé
  const x = Math.round(player.x); // une position entière garde des bords nets
  ctx.fillStyle = COLORS.hull;
  ctx.fillRect(x, player.y + 4, player.w, player.h - 4);
  ctx.fillStyle = COLORS.lamp;
  ctx.fillRect(x + player.w / 2 - 2, player.y, 4, 4);
}
