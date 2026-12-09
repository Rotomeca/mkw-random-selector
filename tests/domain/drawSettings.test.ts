import { describe, expect, it } from 'vitest';
import { selectPool, toggleExcluded, type DrawSettings } from '../../src/domain/DrawSettings';
import { makeCourse } from '../fixtures';

const courses = [
  makeCourse('b1'),
  makeCourse('b2'),
  makeCourse('x1', 'remix'),
  makeCourse('r1', 'retro'),
  makeCourse('r2', 'retro'),
];

const pool = (remix: boolean, retro: boolean): number =>
  selectPool(courses, { mode: 'pure', remix, retro, excluded: [], challenges: false, sound: true, announce: true, shake: false, wakeLock: false } satisfies DrawSettings).length;

describe('selectPool', () => {
  it('applique les interrupteurs de catégorie, base toujours incluse', () => {
    expect(pool(true, true)).toBe(5);
    expect(pool(false, true)).toBe(4);
    expect(pool(true, false)).toBe(3);
    expect(pool(false, false)).toBe(2);
  });
});

describe('exclusions manuelles', () => {
  const base: DrawSettings = { mode: 'pure', remix: true, retro: true, excluded: [], challenges: false, sound: true, announce: true, shake: false, wakeLock: false };
  const ids = (settings: DrawSettings): string[] => selectPool(courses, settings).map((course) => course.id);

  it('retire les circuits exclus du pool, quelle que soit leur catégorie', () => {
    expect(ids({ ...base, excluded: ['b1', 'r2'] })).toEqual(['b2', 'x1', 'r1']);
  });

  it('conserve l’exclusion d’un circuit dont la catégorie est désactivée', () => {
    const settings = { ...base, retro: false, excluded: ['r1'] };
    expect(ids(settings)).toEqual(['b1', 'b2', 'x1']);
    expect(ids({ ...settings, retro: true })).toEqual(['b1', 'b2', 'x1', 'r2']);
  });

  it('bascule l’exclusion dans les deux sens', () => {
    const excluded = toggleExcluded(base, courses, 'b1');
    expect(excluded?.excluded).toEqual(['b1']);
    expect(toggleExcluded(excluded ?? base, courses, 'b1')?.excluded).toEqual([]);
  });

  it('refuse d’exclure le dernier circuit en jeu', () => {
    const almost: DrawSettings = { ...base, remix: false, retro: false, excluded: ['b1'] };
    expect(toggleExcluded(almost, courses, 'b2')).toBeNull();
    expect(toggleExcluded(almost, courses, 'b1')?.excluded).toEqual([]);
  });

  it('refuse un circuit inconnu', () => {
    expect(toggleExcluded(base, courses, 'inconnu')).toBeNull();
  });
});
