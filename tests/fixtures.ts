import type { Course, CourseCategory } from '../src/domain/Course';

export function makeCourse(id: string, category: CourseCategory = 'base'): Course {
  return {
    id,
    name: `Circuit ${id}`,
    cup: 'Coupe test',
    category,
    image: `captures/${id}.webp`,
    scene: { sky1: '#111', sky2: '#222', ground: '#333', sun: '#444', road: '#555', sunSide: 'right' },
  };
}

export function makeCourses(count: number, category: CourseCategory = 'base', prefix = 'c'): Course[] {
  return Array.from({ length: count }, (_, index) => makeCourse(`${prefix}${index}`, category));
}

/** Générateur déterministe (mulberry32) pour des tests reproductibles. */
export function seededRandom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
