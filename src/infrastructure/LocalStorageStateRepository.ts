import { DEFAULT_SNAPSHOT, type Snapshot } from '../application/AppState';
import type { StateRepository } from '../application/ports';
import { snapshotOrDefault, snapshotToPersisted } from './snapshotCodec';

export const STORAGE_KEY = 'mkw-tirage-v1';

/** Persistance dans `localStorage`, versionnée ; toute erreur (stockage absent, JSON corrompu) est absorbée. */
export class LocalStorageStateRepository implements StateRepository {
  constructor(private readonly storage: () => Storage = () => window.localStorage) {}

  load(): Snapshot {
    try {
      const raw = this.storage().getItem(STORAGE_KEY);
      return raw === null ? DEFAULT_SNAPSHOT : snapshotOrDefault(JSON.parse(raw));
    } catch {
      return DEFAULT_SNAPSHOT;
    }
  }

  save(snapshot: Snapshot): void {
    try {
      this.storage().setItem(STORAGE_KEY, JSON.stringify(snapshotToPersisted(snapshot)));
    } catch {
      // Stockage indisponible ou plein : l'application continue sans persistance.
    }
  }
}
