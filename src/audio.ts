import type { GameEvent } from './state';

/** Une note : la fréquence glisse de `from` à `to` (en Hz) pendant que le volume s'éteint. */
interface Note {
  wave: OscillatorType;
  from: number;
  to: number;
  duration: number;
  volume: number;
  delay?: number;
}

const SOUNDS: Record<GameEvent, readonly Note[]> = {
  shot: [{ wave: 'sine', from: 620, to: 1240, duration: 0.09, volume: 0.25 }],
  hit: [
    { wave: 'square', from: 340, to: 90, duration: 0.12, volume: 0.2 },
    { wave: 'sine', from: 180, to: 60, duration: 0.18, volume: 0.4 },
  ],
  hurt: [
    { wave: 'sawtooth', from: 170, to: 38, duration: 0.5, volume: 0.35 },
    { wave: 'square', from: 95, to: 30, duration: 0.6, volume: 0.25 },
  ],
  beat: [{ wave: 'sine', from: 120, to: 55, duration: 0.07, volume: 0.35 }],
  bottle: [
    { wave: 'triangle', from: 880, to: 890, duration: 0.12, volume: 0.35 },
    { wave: 'triangle', from: 1320, to: 1330, duration: 0.25, volume: 0.35, delay: 0.08 },
  ],
  wave: [
    { wave: 'triangle', from: 294, to: 300, duration: 0.2, volume: 0.35 },
    { wave: 'triangle', from: 440, to: 450, duration: 0.35, volume: 0.35, delay: 0.16 },
  ],
  lost: [
    { wave: 'triangle', from: 260, to: 65, duration: 1.1, volume: 0.5 },
    { wave: 'sine', from: 130, to: 40, duration: 1.3, volume: 0.4, delay: 0.1 },
  ],
};

const MASTER_VOLUME = 0.4;

/** Programme les notes d'un événement. Accepte aussi un contexte hors ligne, pour les mesurer. */
export function playSound(ctx: BaseAudioContext, event: GameEvent): void {
  for (const { wave, from, to, duration, volume, delay = 0 } of SOUNDS[event]) {
    const start = ctx.currentTime + delay;
    const end = start + duration;
    const oscillator = ctx.createOscillator();
    oscillator.type = wave;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, end);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volume * MASTER_VOLUME, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, end); // une rampe exponentielle ne peut viser 0

    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(end);
  }
}

/** Les navigateurs interdisent le son avant un premier geste : le contexte naît à ce moment-là. */
export function createAudio(): (event: GameEvent) => void {
  let ctx: AudioContext | undefined;
  const unlock = () => {
    ctx ??= new AudioContext();
    // Un refus n'a rien de grave : le jeu reste muet et on réessaie au geste suivant.
    if (ctx.state !== 'running') ctx.resume().catch(() => undefined);
  };
  // Au doigt, c'est le relâchement qui compte comme geste ; à la souris, l'appui.
  for (const type of ['keydown', 'pointerdown', 'pointerup']) {
    window.addEventListener(type, unlock);
  }
  return (event) => {
    if (ctx?.state === 'running') playSound(ctx, event);
  };
}
