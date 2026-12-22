import {
  BOTTLE,
  CREATURE_HEIGHT,
  CREATURE_WIDTH,
  GAME_HEIGHT,
  GAME_WIDTH,
  HORDE,
  INK,
  RESTART_DELAY,
  START_LIVES,
} from './constants';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Bullet extends Rect {
  /** Vitesse verticale en pixels par seconde : négative vers le haut. */
  vy: number;
  owner: 'player' | 'enemy';
}

export type CreatureKind = 'angler' | 'ray' | 'jellyfish';

export interface Creature extends Rect {
  kind: CreatureKind;
  alive: boolean;
  /** Vrai quand la houle porte la créature vers le haut. Choisit aussi la pose dessinée. */
  lifted: boolean;
}

export interface Horde {
  creatures: Creature[];
  direction: 1 | -1;
  /** Temps restant avant le prochain battement, en secondes. */
  wait: number;
}

/** Un récif : son rectangle englobant et, ligne par ligne, les pixels encore solides. */
export interface Reef extends Rect {
  cells: boolean[];
}

export interface Bottle extends Rect {
  /** Vitesse horizontale en pixels par seconde. */
  vx: number;
}

/** Points affichés un instant à l'endroit où la bouteille a été touchée. */
export interface Popup {
  x: number;
  y: number;
  value: number;
  /** Temps d'affichage restant, en secondes. */
  wait: number;
}

export type Phase = 'menu' | 'playing' | 'intermission' | 'paused' | 'lost';

/** Ce qui vient de se produire : les règles l'annoncent, le son y réagit. */
export type GameEvent = 'shot' | 'hit' | 'hurt' | 'beat' | 'bottle' | 'wave' | 'lost';

export interface GameState {
  phase: Phase;
  /** Phase à retrouver en sortant de la pause. */
  resumePhase: 'playing' | 'intermission';
  /** Événements du dernier pas seulement. */
  events: GameEvent[];
  player: Rect;
  bullets: Bullet[];
  horde: Horde;
  reefs: Reef[];
  /** Numéro de la vague, à partir de 1. */
  wave: number;
  /** Temps restant avant le début de la vague, en secondes. */
  intermissionWait: number;
  bottle: Bottle | null;
  /** Temps restant avant la prochaine bouteille, en secondes. */
  bottleWait: number;
  popup: Popup | null;
  score: number;
  /** Meilleur score, partie en cours comprise. */
  best: number;
  lives: number;
  /** Invulnérabilité restante, en secondes. */
  shield: number;
  /** Temps restant avant le prochain jet d'encre, en secondes. */
  inkWait: number;
  /** Temps restant avant de pouvoir rejouer, en secondes. */
  restartWait: number;
  /** Graine du hasard : la même graine et les mêmes touches donnent la même partie. */
  seed: number;
}

export function createState(seed = 1, phase: Phase = 'playing'): GameState {
  const w = 16;
  const h = 8;
  return {
    phase,
    resumePhase: 'playing',
    events: [],
    player: { x: (GAME_WIDTH - w) / 2, y: GAME_HEIGHT - 32, w, h },
    bullets: [],
    horde: createHorde(1),
    reefs: createReefs(),
    wave: 1,
    intermissionWait: 0,
    bottle: null,
    bottleWait: BOTTLE.minWait,
    popup: null,
    score: 0,
    best: 0,
    lives: START_LIVES,
    shield: 0,
    inkWait: INK.maxWait,
    restartWait: RESTART_DELAY,
    seed,
  };
}

const KINDS: Partial<Record<string, CreatureKind>> = { A: 'angler', R: 'ray', J: 'jellyfish' };

/** Plans des bancs, une vague après l'autre. Un caractère occupe 10 pixels, une ligne 18. */
const FORMATIONS = [
  // Le cône
  ['...A...A...A...', '..R.R.R.R.R.R..', '.J.J.J.J.J.J.J.', 'J.J.J.J.J.J.J.J'],
  // Les deux bancs
  ['..A.A.....A.A..', '.R.R.R...R.R.R.', 'J.J.J.....J.J.J', '.J.J.J...J.J.J.'],
  // Le losange
  ['....A.A.A.A....', '..R.R.R.R.R.R..', 'J.J.J.J.J.J.J.J', '..J.J.J.J.J.J..'],
];
const COLUMN_WIDTH = 10;
const ROW_HEIGHT = 18;
const HORDE_TOP = 40;

export function createHorde(wave: number): Horde {
  const formation = FORMATIONS[(wave - 1) % FORMATIONS.length] ?? [];
  const creatures: Creature[] = [];
  formation.forEach((line, row) => {
    Array.from(line).forEach((symbol, column) => {
      const kind = KINDS[symbol];
      if (!kind) return;
      creatures.push({
        x: HORDE.margin + column * COLUMN_WIDTH,
        y: HORDE_TOP + row * ROW_HEIGHT,
        w: CREATURE_WIDTH,
        h: CREATURE_HEIGHT,
        kind,
        alive: true,
        lifted: Math.floor(column / 2) % 2 === 0,
      });
    });
  });
  return { creatures, direction: 1, wait: HORDE.slowestBeat };
}

/** Trois coraux différents : ramifié, massif et tubulaire. */
const REEF_SHAPES = [
  [
    '..##.....##......##.....',
    '.####...####....####..#.',
    '.####...####.##.####.###',
    '..###..#####.########.##',
    '..######################',
    '.######################.',
    '########################',
    '########################',
    '.######################.',
    '..####################..',
    '..#######..##########...',
    '...#####....########....',
    '...####......######.....',
    '..#####......#######....',
  ],
  [
    '........########........',
    '.....##############.....',
    '...########..########...',
    '..####..########..####..',
    '.######################.',
    '####..######..######..##',
    '########################',
    '##..######..######..####',
    '########################',
    '.######################.',
    '..####################..',
    '...##################...',
    '....######....######....',
    '...######......######...',
  ],
  [
    '.....####.......###.....',
    '.....#..#..####.#.#.....',
    '####.####..#..#.###.####',
    '#..#.####..####.###.#..#',
    '####.####..####.###.####',
    '####.####..####.###.####',
    '#########..#############',
    '########################',
    '########################',
    '.######################.',
    '..####################..',
    '...##################...',
    '....################....',
    '...##################...',
  ],
];
const REEF_Y = 258;
const REEF_FIRST_X = 30;
const REEF_SPACING = 78;

export function createReefs(): Reef[] {
  return REEF_SHAPES.map((shape, i) => ({
    x: REEF_FIRST_X + i * REEF_SPACING,
    y: REEF_Y,
    w: shape[0]?.length ?? 0,
    h: shape.length,
    cells: Array.from(shape.join(''), (pixel) => pixel === '#'),
  }));
}
