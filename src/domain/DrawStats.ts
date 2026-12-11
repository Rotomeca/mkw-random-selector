import { countOf, type CycleState } from './DrawState';
import type { Identifiable } from './Identifiable';

export interface DrawStats {
  readonly poolSize: number;
  /** Éléments du pool déjà tirés dans le cycle (ceux retirés du pool ne comptent pas). */
  readonly usedInPool: number;
  readonly remaining: number;
  readonly minCount: number;
  /** Nombre d'éléments du pool au compteur minimal. */
  readonly leastDrawnCount: number;
}

export function minimumCount(pool: readonly Identifiable[], state: CycleState): number {
  if (pool.length === 0) return 0;
  return Math.min(...pool.map((item) => countOf(state, item.id)));
}

export function computeStats(pool: readonly Identifiable[], state: CycleState): DrawStats {
  const used = new Set(state.used);
  const usedInPool = pool.filter((item) => used.has(item.id)).length;
  const minCount = minimumCount(pool, state);
  return {
    poolSize: pool.length,
    usedInPool,
    remaining: pool.length - usedInPool,
    minCount,
    leastDrawnCount: pool.filter((item) => countOf(state, item.id) === minCount).length,
  };
}
