/** Taille de la scène en pixels logiques : toutes les positions du jeu utilisent cette unité. */
export const GAME_WIDTH = 240;
export const GAME_HEIGHT = 320;

/** Vitesse du joueur, en pixels logiques par seconde. */
export const PLAYER_SPEED = 120;

/** Vitesse du tir du joueur, en pixels logiques par seconde. */
export const SHOT_SPEED = 240;

export const CREATURE_WIDTH = 12;
export const CREATURE_HEIGHT = 10;

/** Marche de la horde : distances en pixels logiques, durées en secondes. */
export const HORDE = {
  margin: 8,
  sidestep: 4,
  descent: 12,
  /** Amplitude de la houle : une créature sur deux monte pendant que l'autre descend. */
  swell: 2,
  slowestBeat: 0.5,
  fastestBeat: 0.06,
} as const;

/** Jets d'encre des créatures. Les délais sont en secondes. */
export const INK = { speed: 100, maxInFlight: 3, minWait: 0.5, maxWait: 1.4 } as const;

/** Pause entre deux vagues, en secondes. */
export const INTERMISSION_TIME = 1.8;

/** La bouteille à la mer : un bonus qui traverse le haut de la scène. */
export const BOTTLE = {
  width: 14,
  height: 7,
  y: 24,
  speed: 45,
  minWait: 10,
  maxWait: 20,
  values: [60, 90, 150],
  /** Durée d'affichage des points gagnés, en secondes. */
  popupTime: 1,
} as const;

/** Rayon du trou laissé par un impact dans un récif, en pixels logiques. */
export const CRATER_RADIUS = 3;

export const START_LIVES = 3;
/** Durée d'invulnérabilité après un coup, en secondes. */
export const SHIELD_TIME = 1.5;
/** Temps à passer sans tirer avant de pouvoir relancer une partie, en secondes. */
export const RESTART_DELAY = 0.6;

/** Points par espèce : les plus éloignées du joueur rapportent le plus. */
export const POINTS = { jellyfish: 15, ray: 25, angler: 40 } as const;

export const COLORS = {
  sea: '#0b2036',
  lamp: '#ffd27a',
  shot: '#fff4d6',
  angler: '#ff8fa3',
  ray: '#8ce0c8',
  jellyfish: '#b79cf2',
  ink: '#e06bd0',
  veil: 'rgb(5 11 20 / 75%)',
  text: '#dbe9f4',
  bottle: '#9be564',
  coral: '#ff9e6d',
  hull: '#c8553d',
} as const;
