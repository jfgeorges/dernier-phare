const GAME_KEYS = new Set(['ArrowLeft', 'ArrowRight', 'Space']);
const PAUSE_KEYS = new Set(['KeyP', 'Escape']);

/** Mémoire des touches. Séparée du navigateur pour être testable. */
export class KeyMemory {
  readonly #keys = new Set<string>();
  readonly #released = new Set<string>();

  /** Les touches à prendre en compte pendant le pas courant. */
  get keys(): ReadonlySet<string> {
    return this.#keys;
  }

  press(code: string): void {
    this.#keys.add(code);
    this.#released.delete(code);
  }

  /** La touche reste visible jusqu'à la fin du pas : un appui très bref n'est jamais perdu. */
  release(code: string): void {
    this.#released.add(code);
  }

  /** À appeler après chaque pas de simulation. */
  endStep(): void {
    for (const code of this.#released) this.#keys.delete(code);
    this.#released.clear();
  }

  clear(): void {
    this.#keys.clear();
    this.#released.clear();
  }
}

/** Branche le clavier et les boutons tactiles sur une même mémoire de touches. */
export function createInput(
  buttons: Iterable<HTMLButtonElement>,
  onPauseKey: () => void,
): KeyMemory {
  const memory = new KeyMemory();

  window.addEventListener('keydown', (e) => {
    // Avec Cmd, macOS n'envoie pas toujours le relâchement : on repart de zéro.
    if (e.metaKey || e.ctrlKey || e.altKey) {
      memory.clear();
      return;
    }
    if (PAUSE_KEYS.has(e.code) && !e.repeat) {
      onPauseKey();
      memory.clear();
      return;
    }
    if (!GAME_KEYS.has(e.code)) return;
    e.preventDefault(); // ni défilement de page, ni clic sur un bouton
    // Une répétition n'est pas un nouvel appui : tenir le tir ne doit pas quitter la pause.
    if (!e.repeat) memory.press(e.code);
  });
  window.addEventListener('keyup', (e) => {
    memory.release(e.code);
  });

  for (const button of buttons) bindButton(button, memory);
  return memory;
}

function bindButton(button: HTMLButtonElement, memory: KeyMemory): void {
  const code = button.dataset.key;
  if (!code || !GAME_KEYS.has(code)) throw new Error('Bouton tactile sans data-key valide.');

  const release = () => {
    memory.release(code);
  };
  button.addEventListener('pointerdown', (e) => {
    memory.press(code);
    // Le bouton reste suivi même si le doigt glisse en dehors.
    button.setPointerCapture(e.pointerId);
  });
  button.addEventListener('pointerup', release);
  button.addEventListener('pointercancel', release);
  button.addEventListener('contextmenu', (e) => {
    e.preventDefault(); // un appui long ne doit pas ouvrir de menu
  });
}
