import { describe, expect, it } from 'vitest';
import { createInitialState, DEFAULT_SNAPSHOT, type AppState } from '../../src/application/AppState';
import { Store } from '../../src/application/Store';
import { encodeSnapshot } from '../../src/infrastructure/snapshotCodec';
import { createActions, FIXED_DATE } from '../helpers';

const imported = {
  settings: { mode: 'unique' as const, remix: false, retro: false, excluded: ['a'], challenges: true, sound: true, announce: true, shake: false, wakeLock: false },
  draw: { counts: { a: 4 }, used: ['a'], history: [{ id: 'a', num: 4 }], total: 4 },
};
const validFile = encodeSnapshot(imported, FIXED_DATE);

function setup(): ReturnType<typeof createActions> & { store: Store<AppState> } {
  const store = new Store<AppState>(createInitialState(DEFAULT_SNAPSHOT));
  return { store, ...createActions(store) };
}

describe('export', () => {
  it('télécharge un fichier daté puis annonce son nom', async () => {
    const { store, actions, files } = setup();
    await actions.exportState();
    expect(files.downloads).toHaveLength(1);
    expect(files.downloads[0]?.fileName).toBe('tirage-mkw-2026-12-09.json');
    expect(store.state.notice).toBe('exported');
    expect(store.state.noticeDetail).toBe('tirage-mkw-2026-12-09.json');
  });

  it('signale un échec et reste muet si l’utilisateur annule', async () => {
    const { store, actions, files } = setup();
    files.nextDownload = 'failed';
    await actions.exportState();
    expect(store.state.notice).toBe('exportFailed');
    store.patch({ notice: null });
    files.nextDownload = 'cancelled';
    await actions.exportState();
    expect(store.state.notice).toBeNull();
  });

  it('efface le message après quelques secondes', async () => {
    const { store, actions, scheduler } = setup();
    await actions.exportState();
    scheduler.advance(4000);
    expect(store.state.notice).toBeNull();
  });
});

describe('import', () => {
  it('refuse un fichier invalide sans toucher aux données', () => {
    const { store, actions } = setup();
    actions.importState('{pas du json');
    expect(store.state.notice).toBe('invalidFile');
    expect(store.state.pendingImport).toBeNull();
    expect(store.state.draw).toBe(DEFAULT_SNAPSHOT.draw);
  });

  it('attend la confirmation, puis remplace réglages et tirages', () => {
    const { store, actions } = setup();
    actions.importState(validFile);
    expect(store.state.pendingImport).toEqual(imported);
    expect(store.state.draw).toBe(DEFAULT_SNAPSHOT.draw);
    actions.confirmImport();
    expect(store.state.settings).toEqual(imported.settings);
    expect(store.state.draw).toEqual(imported.draw);
    expect(store.state.pendingImport).toBeNull();
    expect(store.state.notice).toBe('imported');
  });

  it('abandonne l’import sur annulation', () => {
    const { store, actions } = setup();
    actions.importState(validFile);
    actions.cancelImport();
    actions.confirmImport();
    expect(store.state.draw).toBe(DEFAULT_SNAPSHOT.draw);
  });

  it('est interdit pendant la roulette', () => {
    const { store, actions } = setup();
    store.patch({ roulette: { spinning: true, hitId: 'a' } });
    actions.importState(validFile);
    expect(store.state.pendingImport).toBeNull();
  });

  it('lit le fichier choisi par l’utilisateur', async () => {
    const { store, actions, files } = setup();
    files.nextPick = validFile;
    await actions.chooseImportFile();
    expect(store.state.pendingImport).toEqual(imported);
  });
});
