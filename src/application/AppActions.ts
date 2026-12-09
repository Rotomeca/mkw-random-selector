import type { ToggleableCategory } from '../domain/DrawSettings';
import { isDrawMode, type DrawMode } from '../domain/DrawSettings';
import { EMPTY_DRAW_STATE } from '../domain/DrawState';
import type { AppState, View } from './AppState';
import type { Store } from './Store';

/** Actions simples de l'interface : réglages, navigation, remise à zéro. */
export class AppActions {
  constructor(private readonly store: Store<AppState>) {}

  setMode(mode: DrawMode): void {
    if (!isDrawMode(mode)) return;
    this.store.update((state) =>
      state.settings.mode === mode ? state : { ...state, settings: { ...state.settings, mode }, notice: null },
    );
  }

  setCategoryEnabled(category: ToggleableCategory, enabled: boolean): void {
    this.store.update((state) =>
      state.settings[category] === enabled
        ? state
        : { ...state, settings: { ...state.settings, [category]: enabled }, notice: null },
    );
  }

  setView(view: View): void {
    this.store.patch({ view });
  }

  openSettings(): void {
    this.store.patch({ settingsOpen: true });
  }

  closeSettings(): void {
    this.store.patch({ settingsOpen: false });
  }

  /** Vide compteurs, cycle, historique et total ; le mode et les interrupteurs sont conservés. */
  resetCounters(): void {
    this.store.update((state) =>
      state.roulette.spinning
        ? state
        : { ...state, draw: EMPTY_DRAW_STATE, pickedId: null, notice: null },
    );
  }
}
