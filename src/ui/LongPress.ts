export interface LongPressHandlers {
  /** Appelé quand l'appui dure assez longtemps. */
  readonly onLongPress: () => void;
  /** L'appui commence ou s'arrête sans aboutir : sert au retour visuel. */
  readonly onPressingChange: (pressing: boolean) => void;
  /** Faux pour ignorer les appuis (roulette, mode sélection). */
  readonly isEnabled: () => boolean;
}

export const LONG_PRESS_MS = 500;

/**
 * Détecte un appui long (événements pointer : doigt ou souris) sur un élément et bloque
 * le menu contextuel. Le clic qui suit un appui long est à ignorer via `consumeClick`.
 */
export class LongPress {
  private timer: ReturnType<typeof setTimeout> | null = null;
  private fired = false;

  constructor(
    element: HTMLElement,
    private readonly handlers: LongPressHandlers,
  ) {
    element.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || !handlers.isEnabled()) return;
      this.fired = false;
      this.cancel();
      handlers.onPressingChange(true);
      this.timer = setTimeout(() => {
        this.timer = null;
        this.fired = true;
        handlers.onPressingChange(false);
        handlers.onLongPress();
      }, LONG_PRESS_MS);
    });
    for (const type of ['pointerup', 'pointerleave', 'pointercancel'] as const) {
      element.addEventListener(type, () => this.cancel());
    }
    element.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  /** Vrai une seule fois après un appui long : le clic suivant ne doit rien faire. */
  consumeClick(): boolean {
    const wasLong = this.fired;
    this.fired = false;
    return wasLong;
  }

  private cancel(): void {
    if (this.timer === null) return;
    clearTimeout(this.timer);
    this.timer = null;
    this.handlers.onPressingChange(false);
  }
}
