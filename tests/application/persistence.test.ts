import { describe, expect, it } from 'vitest';
import { createInitialState, DEFAULT_SNAPSHOT, type AppState, type Snapshot } from '../../src/application/AppState';
import { bindPersistence } from '../../src/application/bindPersistence';
import type { StateRepository } from '../../src/application/ports';
import { Store } from '../../src/application/Store';
import { createActions } from '../helpers';
import { LocalStorageStateRepository, STORAGE_KEY } from '../../src/infrastructure/LocalStorageStateRepository';

class MemoryStorage implements Pick<Storage, 'getItem' | 'setItem'> {
  readonly data = new Map<string, string>();
  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }
}

const asStorage = (memory: MemoryStorage): (() => Storage) => () => memory as unknown as Storage;

describe('LocalStorageStateRepository', () => {
  it('relit ce qu’il a écrit, y compris les id inconnus', () => {
    const memory = new MemoryStorage();
    const repository = new LocalStorageStateRepository(asStorage(memory));
    const snapshot: Snapshot = {
      settings: { mode: 'unique', remix: false, retro: true, excluded: ['x'], sound: true, announce: true, shake: false, wakeLock: false },
      draw: { counts: { a: 2, disparu: 1 }, used: ['a', 'disparu'], history: [{ id: 'a', num: 3 }], total: 3 },
      rally: { counts: { turbo: 1, disparu: 2 }, used: ['turbo'], history: [{ id: 'turbo', num: 3 }], total: 3 },
    };
    repository.save(snapshot);
    expect(repository.load()).toEqual(snapshot);
  });

  it('repart de l’état par défaut si le JSON est corrompu', () => {
    const memory = new MemoryStorage();
    memory.setItem(STORAGE_KEY, '{pas du json');
    expect(new LocalStorageStateRepository(asStorage(memory)).load()).toEqual(DEFAULT_SNAPSHOT);
  });

  it('repart de l’état par défaut si le stockage est indisponible', () => {
    const broken = (): Storage => {
      throw new Error('indisponible');
    };
    const repository = new LocalStorageStateRepository(broken);
    expect(repository.load()).toEqual(DEFAULT_SNAPSHOT);
    expect(() => repository.save(DEFAULT_SNAPSHOT)).not.toThrow();
  });

  it('ignore une version inconnue et nettoie les champs invalides', () => {
    const memory = new MemoryStorage();
    const repository = new LocalStorageStateRepository(asStorage(memory));
    memory.setItem(STORAGE_KEY, JSON.stringify({ version: 99, mode: 'unique' }));
    expect(repository.load()).toEqual(DEFAULT_SNAPSHOT);

    memory.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, mode: 'nimporte', retro: 'oui', counts: { a: -1, b: 2 }, used: [1, 'x'], history: [{ id: 'a' }], total: 'x' }),
    );
    const loaded = repository.load();
    expect(loaded.settings).toEqual(DEFAULT_SNAPSHOT.settings);
    expect(loaded.draw).toEqual({ counts: { b: 2 }, used: ['x'], history: [], total: 0 });
  });
});

describe('bindPersistence', () => {
  it('sauvegarde sur changement de mode, d’interrupteur et de remise à zéro, pas sur un changement d’affichage', () => {
    const saved: Snapshot[] = [];
    const repository: StateRepository = { load: () => DEFAULT_SNAPSHOT, save: (s) => saved.push(s) };
    const store = new Store<AppState>(createInitialState(DEFAULT_SNAPSHOT));
    bindPersistence(store, repository);
    const { actions } = createActions(store);

    actions.setView('history');
    actions.openSettings();
    expect(saved).toHaveLength(0);

    actions.setMode('least');
    actions.setCategoryEnabled('remix', false);
    actions.setMode('least');
    expect(saved).toHaveLength(2);
    expect(saved.at(-1)?.settings).toEqual({ mode: 'least', remix: false, retro: true, excluded: [], sound: true, announce: true, shake: false, wakeLock: false });
  });
});
