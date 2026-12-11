import { describe, expect, it } from 'vitest';
import { DEFAULT_SNAPSHOT, type Snapshot } from '../../src/application/AppState';
import { decodeSnapshot, encodeSnapshot } from '../../src/infrastructure/snapshotCodec';

const snapshot: Snapshot = {
  settings: { mode: 'least', remix: false, retro: true, excluded: ['x'], sound: true, announce: true, shake: false, wakeLock: false },
  draw: { counts: { a: 2, disparu: 1 }, used: ['a'], history: [{ id: 'disparu', num: 3 }, { id: 'a', num: 2 }], total: 3 },
  rally: { counts: { turbo: 2, inconnu: 1 }, used: ['turbo'], history: [{ id: 'inconnu', num: 3 }, { id: 'turbo', num: 2 }], total: 3 },
};

describe('snapshotCodec', () => {
  it('fait un aller-retour sans perte, id inconnus compris', () => {
    expect(decodeSnapshot(encodeSnapshot(snapshot, new Date(0)))).toEqual(snapshot);
  });

  it('écrit l’enveloppe attendue', () => {
    const parsed: unknown = JSON.parse(encodeSnapshot(snapshot, new Date('2026-12-09T10:00:00Z')));
    expect(parsed).toMatchObject({ app: 'mkw-tirage', exportedAt: '2026-12-09T10:00:00.000Z', data: { version: 1, total: 3 } });
  });

  it.each(['{pas du json', '', '[]', 'null', '42'])('refuse un contenu invalide (%s)', (json) => {
    expect(decodeSnapshot(json)).toBeNull();
  });

  it('refuse un fichier sans l’identifiant de l’application ou d’une autre application', () => {
    const data = { version: 1, mode: 'pure', counts: {}, used: [], history: [], total: 0 };
    expect(decodeSnapshot(JSON.stringify({ data }))).toBeNull();
    expect(decodeSnapshot(JSON.stringify({ app: 'autre', data }))).toBeNull();
  });

  it('refuse des données de version inconnue ou absentes', () => {
    expect(decodeSnapshot(JSON.stringify({ app: 'mkw-tirage', data: { version: 99 } }))).toBeNull();
    expect(decodeSnapshot(JSON.stringify({ app: 'mkw-tirage' }))).toBeNull();
  });

  it('remplace les champs absents par leurs valeurs par défaut', () => {
    const minimal = JSON.stringify({ app: 'mkw-tirage', data: { version: 1 } });
    expect(decodeSnapshot(minimal)).toEqual(DEFAULT_SNAPSHOT);
  });

  it('relit un état v2 contenant des défis, sans erreur ni perte du reste', () => {
    const v2 = {
      version: 1, mode: 'unique', retro: false, remix: true, excluded: ['x'], challenges: true, sound: false,
      counts: { a: 2 }, used: ['a'], history: [{ id: 'a', num: 2, challengeId: 'no-items' }, { id: 'b', num: 1 }], total: 2,
    };
    const decoded = decodeSnapshot(JSON.stringify({ app: 'mkw-tirage', data: v2 }));
    expect(decoded?.settings).toMatchObject({ mode: 'unique', retro: false, excluded: ['x'], sound: false });
    expect(decoded?.settings).not.toHaveProperty('challenges');
    expect(decoded?.draw).toEqual({ counts: { a: 2 }, used: ['a'], history: [{ id: 'a', num: 2 }, { id: 'b', num: 1 }], total: 2 });
    expect(decoded?.rally).toEqual({ counts: {}, used: [], history: [], total: 0 });
  });
});
