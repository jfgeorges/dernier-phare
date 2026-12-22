import { carve, erase, findImpact, overlaps } from './collision';
import {
  BOTTLE,
  CRATER_RADIUS,
  GAME_HEIGHT,
  GAME_WIDTH,
  HORDE,
  INK,
  INTERMISSION_TIME,
  PLAYER_SPEED,
  POINTS,
  SHIELD_TIME,
  SHOT_SPEED,
} from './constants';
import { nextRandom } from './random';
import {
  createHorde,
  createReefs,
  createState,
  type Bullet,
  type Creature,
  type GameState,
  type Horde,
  type Rect,
} from './state';

/** Fait avancer le jeu de `dt` secondes, selon les touches enfoncées à cet instant. */
export function update(state: GameState, keys: ReadonlySet<string>, dt: number): void {
  state.events = [];
  switch (state.phase) {
    case 'menu':
      if (keys.has('Space')) state.phase = 'playing';
      break;
    case 'paused':
      if (keys.has('Space')) togglePause(state);
      break;
    case 'playing':
      play(state, keys, dt);
      break;
    case 'intermission':
      movePlayer(state.player, keys, dt);
      state.intermissionWait -= dt;
      if (state.intermissionWait <= 0) state.phase = 'playing';
      break;
    case 'lost':
      waitForRestart(state, keys, dt);
      break;
  }
}

/** Met la partie en pause ; sans effet au menu, en fin de partie ou si elle l'est déjà. */
export function pause(state: GameState): void {
  if (state.phase !== 'playing' && state.phase !== 'intermission') return;
  state.resumePhase = state.phase;
  state.phase = 'paused';
}

export function togglePause(state: GameState): void {
  if (state.phase === 'paused') state.phase = state.resumePhase;
  else pause(state);
}

function addScore(state: GameState, points: number): void {
  state.score += points;
  state.best = Math.max(state.best, state.score);
}

function play(state: GameState, keys: ReadonlySet<string>, dt: number): void {
  movePlayer(state.player, keys, dt);
  moveBullets(state, dt);
  hitReefs(state);
  moveBottle(state, dt);
  hitBottle(state);
  // Deux contrôles : sinon, un tir qui monte et une horde qui descend se croiseraient sans contact.
  hitCreatures(state);
  moveHorde(state, dt);
  hitCreatures(state);
  crushReefs(state);
  spitInk(state, dt);
  hitPlayer(state, dt);
  if (keys.has('Space')) fire(state);
  checkEnd(state);
}

/** Difficulté d'une vague : les délais raccourcissent, puis se stabilisent pour rester jouables. */
export function difficulty(wave: number): { beat: number; ink: number; maxInk: number } {
  return {
    beat: Math.max(0.4, 0.88 ** (wave - 1)),
    ink: Math.max(0.4, 0.9 ** (wave - 1)),
    maxInk: Math.min(6, INK.maxInFlight + Math.floor((wave - 1) / 2)),
  };
}

function checkEnd(state: GameState): void {
  const alive = state.horde.creatures.filter((c) => c.alive);
  if (state.lives === 0 || alive.some((c) => c.y + c.h >= state.player.y)) {
    state.phase = 'lost';
    state.events.push('lost');
  } else if (alive.length === 0) startNextWave(state);
}

/** Nouveau banc et récifs repoussés ; le score, les vies et la position du joueur sont gardés. */
function startNextWave(state: GameState): void {
  state.wave += 1;
  state.events.push('wave');
  state.phase = 'intermission';
  state.intermissionWait = INTERMISSION_TIME;
  state.horde = createHorde(state.wave);
  state.reefs = createReefs();
  state.bullets = [];
  state.inkWait = INK.maxWait;
  state.shield = 0;
}

function randomBetween(state: GameState, min: number, max: number): number {
  return min + nextRandom(state) * (max - min);
}

/** Fait dériver la bouteille, ou décompte le temps avant la prochaine. */
function moveBottle(state: GameState, dt: number): void {
  if (state.popup) {
    state.popup.wait -= dt;
    if (state.popup.wait <= 0) state.popup = null;
  }

  const { bottle } = state;
  if (bottle) {
    bottle.x += bottle.vx * dt;
    if (bottle.x + bottle.w < 0 || bottle.x > GAME_WIDTH) state.bottle = null;
    return;
  }
  state.bottleWait -= dt;
  if (state.bottleWait > 0) return;
  state.bottleWait = randomBetween(state, BOTTLE.minWait, BOTTLE.maxWait);
  const fromLeft = nextRandom(state) < 0.5;
  state.bottle = {
    x: fromLeft ? -BOTTLE.width : GAME_WIDTH,
    y: BOTTLE.y,
    w: BOTTLE.width,
    h: BOTTLE.height,
    vx: fromLeft ? BOTTLE.speed : -BOTTLE.speed,
  };
}

function hitBottle(state: GameState): void {
  const { bottle } = state;
  if (!bottle) return;
  const shot = state.bullets.find((b) => b.owner === 'player' && overlaps(b, bottle));
  if (!shot) return;
  const value = BOTTLE.values[Math.floor(nextRandom(state) * BOTTLE.values.length)] ?? 0;
  addScore(state, value);
  state.events.push('bottle');
  state.popup = { x: bottle.x, y: bottle.y, value, wait: BOTTLE.popupTime };
  state.bottle = null;
  state.bullets = state.bullets.filter((b) => b !== shot);
}

/** Le délai ne s'écoule que tir relâché : mourir en tirant ne relance pas la partie. */
function waitForRestart(state: GameState, keys: ReadonlySet<string>, dt: number): void {
  if (!keys.has('Space')) state.restartWait -= dt;
  else if (state.restartWait <= 0) {
    Object.assign(state, createState(state.seed), { best: state.best });
  }
}

/** À intervalle irrégulier, une créature dont la voie est libre crache un jet d'encre. */
function spitInk(state: GameState, dt: number): void {
  state.inkWait -= dt;
  if (state.inkWait > 0) return;
  const { ink, maxInk } = difficulty(state.wave);
  state.inkWait = ink * randomBetween(state, INK.minWait, INK.maxWait);
  if (state.bullets.filter((b) => b.owner === 'enemy').length >= maxInk) return;

  const alive = state.horde.creatures.filter((c) => c.alive);
  const front = alive.filter((c) => !alive.some((other) => isBelow(other, c)));
  const shooter = front[Math.floor(nextRandom(state) * front.length)];
  if (!shooter) return;
  const w = 3;
  state.bullets.push({
    x: shooter.x + (shooter.w - w) / 2,
    y: shooter.y + shooter.h,
    w,
    h: 5,
    vy: INK.speed,
    owner: 'enemy',
  });
}

function isBelow(a: Rect, b: Rect): boolean {
  return a.y >= b.y + b.h && a.x < b.x + b.w && a.x + a.w > b.x;
}

/** Un coup coûte une vie, efface l'encre en vol et protège le joueur un court instant. */
function hitPlayer(state: GameState, dt: number): void {
  state.shield = Math.max(0, state.shield - dt);
  if (state.shield > 0) return;
  if (!state.bullets.some((b) => b.owner === 'enemy' && overlaps(b, state.player))) return;
  state.lives -= 1;
  state.events.push('hurt');
  state.shield = SHIELD_TIME;
  state.bullets = state.bullets.filter((b) => b.owner === 'player');
}

/** Un tir, ami ou ennemi, creuse le premier récif rencontré et disparaît. */
function hitReefs(state: GameState): void {
  state.bullets = state.bullets.filter((bullet) => {
    for (const reef of state.reefs) {
      const impact = findImpact(reef, bullet, bullet.vy < 0);
      if (!impact) continue;
      carve(reef, impact, CRATER_RADIUS);
      return false;
    }
    return true;
  });
}

/** Une créature qui descend jusqu'aux récifs les broie sur son passage. */
function crushReefs({ horde, reefs }: GameState): void {
  for (const creature of horde.creatures) {
    if (creature.alive) for (const reef of reefs) erase(reef, creature);
  }
}

/** Chaque tir du joueur touche au plus une créature, puis disparaît. */
function hitCreatures(state: GameState): void {
  state.bullets = state.bullets.filter((bullet) => {
    if (bullet.owner !== 'player') return true;
    const target = state.horde.creatures.find((c) => c.alive && overlaps(bullet, c));
    if (!target) return true;
    target.alive = false;
    addScore(state, POINTS[target.kind]);
    state.events.push('hit');
    return false;
  });
}

function movePlayer(player: Rect, keys: ReadonlySet<string>, dt: number): void {
  const direction = Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'));
  const x = player.x + direction * PLAYER_SPEED * dt;
  player.x = Math.max(0, Math.min(GAME_WIDTH - player.w, x));
}

/** Déplace les tirs et oublie ceux qui ont quitté la scène. */
function moveBullets(state: GameState, dt: number): void {
  for (const bullet of state.bullets) bullet.y += bullet.vy * dt;
  state.bullets = state.bullets.filter((b) => b.y + b.h > 0 && b.y < GAME_HEIGHT);
}

/** Tire depuis la lampe, sauf si un tir du joueur est encore en vol. */
function fire(state: GameState): void {
  if (state.bullets.some((b) => b.owner === 'player')) return;
  state.bullets.push(createShot(state.player));
  state.events.push('shot');
}

function createShot(player: Rect): Bullet {
  const w = 2;
  const h = 6;
  return {
    x: player.x + (player.w - w) / 2,
    y: player.y - h,
    w,
    h,
    vy: -SHOT_SPEED,
    owner: 'player',
  };
}

/** Durée d'un battement : elle raccourcit à mesure que la horde se vide. */
export function beatDuration(alive: number, total: number): number {
  const { slowestBeat, fastestBeat } = HORDE;
  return fastestBeat + (slowestBeat - fastestBeat) * (alive / total);
}

function moveHorde({ horde, wave, events }: GameState, dt: number): void {
  horde.wait -= dt;
  if (horde.wait > 0) return;

  const alive = horde.creatures.filter((c) => c.alive);
  if (alive.length > 0) events.push('beat');
  horde.wait += beatDuration(alive.length, horde.creatures.length) * difficulty(wave).beat;
  beat(horde, alive);
}

/** Un battement : toute la horde fait un pas de côté, ou descend et repart en sens inverse. */
function beat(horde: Horde, alive: Creature[]): void {
  const dx = horde.direction * HORDE.sidestep;
  const blocked = alive.some(
    (c) => c.x + dx < HORDE.margin || c.x + c.w + dx > GAME_WIDTH - HORDE.margin,
  );
  if (blocked) horde.direction = horde.direction === 1 ? -1 : 1;

  for (const c of alive) {
    if (blocked) c.y += HORDE.descent;
    else c.x += dx;
    c.y += c.lifted ? HORDE.swell : -HORDE.swell;
    c.lifted = !c.lifted;
  }
}
