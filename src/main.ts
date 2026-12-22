import { createAudio } from './audio';
import { createInput } from './input';
import { startLoop } from './loop';
import { createSprites, fitCanvas, render, setupCanvas } from './render';
import { createState } from './state';
import { loadBest, saveBest } from './storage';
import { pause, togglePause, update } from './update';

const stage = document.querySelector<HTMLElement>('#stage');
const canvas = document.querySelector<HTMLCanvasElement>('#game');
const pauseButton = document.querySelector<HTMLButtonElement>('#pause');
if (!stage || !canvas || !pauseButton) throw new Error('Élément manquant dans index.html.');

const ctx = setupCanvas(canvas);
new ResizeObserver(() => {
  fitCanvas(canvas, stage);
}).observe(stage);

const sprites = createSprites();
const state = createState(Date.now() % 2 ** 32, 'menu');
state.best = loadBest();
const play = createAudio();

const input = createInput(document.querySelectorAll<HTMLButtonElement>('button[data-key]'), () => {
  togglePause(state);
});
pauseButton.addEventListener('click', () => {
  togglePause(state);
  input.clear();
});

/** Le joueur s'en va : on met en pause et on garde le record, au cas où il ne reviendrait pas. */
function leave(): void {
  pause(state);
  input.clear();
  saveBest(state.best);
}
window.addEventListener('blur', leave);
window.addEventListener('pagehide', leave);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) leave();
});

startLoop(
  (dt) => {
    update(state, input.keys, dt);
    input.endStep();
    for (const event of state.events) play(event);
    if (state.events.includes('lost')) saveBest(state.best);
  },
  () => {
    render(ctx, state, sprites);
  },
);
