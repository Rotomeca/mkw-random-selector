import type { Course } from './Course';
import { countOf, type DrawState } from './DrawState';

export interface DrawStats {
  readonly poolSize: number;
  /** Circuits du pool déjà tirés dans le cycle (les circuits retirés du pool ne comptent pas). */
  readonly usedInPool: number;
  readonly remaining: number;
  readonly minCount: number;
  /** Nombre de circuits du pool au compteur minimal. */
  readonly leastDrawnCount: number;
}

export function minimumCount(pool: readonly Course[], state: DrawState): number {
  if (pool.length === 0) return 0;
  return Math.min(...pool.map((course) => countOf(state, course.id)));
}

export function computeStats(pool: readonly Course[], state: DrawState): DrawStats {
  const used = new Set(state.used);
  const usedInPool = pool.filter((course) => used.has(course.id)).length;
  const minCount = minimumCount(pool, state);
  return {
    poolSize: pool.length,
    usedInPool,
    remaining: pool.length - usedInPool,
    minCount,
    leastDrawnCount: pool.filter((course) => countOf(state, course.id) === minCount).length,
  };
}
