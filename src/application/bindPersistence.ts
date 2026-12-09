import type { AppState } from './AppState';
import type { StateRepository } from './ports';
import type { Store, Unsubscribe } from './Store';

/** Sauvegarde l'état dès que les réglages ou les tirages changent (et seulement alors). */
export function bindPersistence(store: Store<AppState>, repository: StateRepository): Unsubscribe {
  let { settings, draw } = store.state;
  return store.subscribe((state) => {
    if (state.settings === settings && state.draw === draw) return;
    ({ settings, draw } = state);
    repository.save({ settings, draw });
  });
}
