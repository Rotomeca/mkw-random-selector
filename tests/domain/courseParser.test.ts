import { describe, expect, it, vi } from 'vitest';
import { parseCourses } from '../../src/domain/CourseParser';
import { makeCourse } from '../fixtures';

describe('parseCourses', () => {
  it('accepte des entrées valides', () => {
    const report = vi.fn();
    const course = makeCourse('a');
    expect(parseCourses({ courses: [course] }, report)).toEqual([course]);
    expect(report).not.toHaveBeenCalled();
  });

  it('ignore et signale les entrées invalides sans planter', () => {
    const report = vi.fn();
    const good = makeCourse('ok');
    const broken = { ...makeCourse('bad'), category: 'inconnue' };
    const result = parseCourses({ courses: [broken, 42, good, { ...good }] }, report);
    expect(result).toEqual([good]);
    expect(report).toHaveBeenCalledTimes(3);
  });

  it('signale une racine invalide', () => {
    const report = vi.fn();
    expect(parseCourses(null, report)).toEqual([]);
    expect(report).toHaveBeenCalledOnce();
  });

  it('valide le fichier data/courses.json réel (48 circuits)', async () => {
    const raw: unknown = (await import('../../data/courses.json')).default;
    const report = vi.fn();
    const courses = parseCourses(raw, report);
    expect(report).not.toHaveBeenCalled();
    expect(courses).toHaveLength(48);
    const count = (category: string): number => courses.filter((c) => c.category === category).length;
    expect([count('base'), count('remix'), count('retro')]).toEqual([30, 8, 10]);
  });
});
