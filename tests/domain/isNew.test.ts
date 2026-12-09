import { describe, expect, it } from 'vitest';
import { parseCourses, parseLatestUpdate } from '../../src/domain/CourseParser';
import { isNew } from '../../src/domain/isNew';
import { makeCourse } from '../fixtures';

const fresh = { ...makeCourse('x', 'remix'), addedIn: '1.9.0' };
const older = { ...makeCourse('r', 'retro'), addedIn: '1.8.0' };

describe('isNew', () => {
  it('est vrai tant que le circuit de la dernière mise à jour n’a pas été tiré', () => {
    expect(isNew(fresh, {}, '1.9.0')).toBe(true);
    expect(isNew(fresh, { x: 0 }, '1.9.0')).toBe(true);
  });

  it('ne l’est plus après un tirage', () => {
    expect(isNew(fresh, { x: 1 }, '1.9.0')).toBe(false);
  });

  it('ne l’est jamais pour une ancienne version ou sans version', () => {
    expect(isNew(older, {}, '1.9.0')).toBe(false);
    expect(isNew(makeCourse('b'), {}, '1.9.0')).toBe(false);
    expect(isNew(fresh, {}, null)).toBe(false);
  });

  it('suit un changement de latestUpdate', () => {
    expect(isNew(older, {}, '1.8.0')).toBe(true);
    expect(isNew(fresh, {}, '2.0.0')).toBe(false);
  });
});

describe('lecture de addedIn et latestUpdate', () => {
  const entry = { ...makeCourse('x'), addedIn: '1.9.0' };
  it('conserve addedIn et rejette une valeur vide', () => {
    const reasons: string[] = [];
    const courses = parseCourses({ courses: [entry, { ...entry, id: 'y', addedIn: '' }] }, (_i, r) => reasons.push(r));
    expect(courses.map((course) => course.addedIn)).toEqual(['1.9.0']);
    expect(reasons).toHaveLength(1);
  });

  it('lit latestUpdate, ou null', () => {
    expect(parseLatestUpdate({ latestUpdate: '1.9.0' })).toBe('1.9.0');
    expect(parseLatestUpdate({})).toBeNull();
    expect(parseLatestUpdate(null)).toBeNull();
  });
});

describe('data/courses.json', () => {
  it('marque exactement les 8 tracés alternatifs comme nouveaux', async () => {
    const { loadCourses, loadLatestUpdate } = await import('../../src/infrastructure/loadCourses');
    const latest = loadLatestUpdate();
    const fresh = loadCourses().filter((course) => isNew(course, {}, latest));
    expect(latest).toBe('1.9.0');
    expect(fresh).toHaveLength(8);
    expect(fresh.every((course) => course.category === 'remix')).toBe(true);
  });
});
