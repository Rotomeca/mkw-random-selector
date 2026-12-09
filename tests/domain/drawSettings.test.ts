import { describe, expect, it } from 'vitest';
import { selectPool, type DrawSettings } from '../../src/domain/DrawSettings';
import { makeCourse } from '../fixtures';

const courses = [
  makeCourse('b1'),
  makeCourse('b2'),
  makeCourse('x1', 'remix'),
  makeCourse('r1', 'retro'),
  makeCourse('r2', 'retro'),
];

const pool = (remix: boolean, retro: boolean): number =>
  selectPool(courses, { mode: 'pure', remix, retro } satisfies DrawSettings).length;

describe('selectPool', () => {
  it('applique les interrupteurs de catégorie, base toujours incluse', () => {
    expect(pool(true, true)).toBe(5);
    expect(pool(false, true)).toBe(4);
    expect(pool(true, false)).toBe(3);
    expect(pool(false, false)).toBe(2);
  });
});
