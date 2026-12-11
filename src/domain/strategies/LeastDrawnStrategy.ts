import { countOf, type CycleState } from '../DrawState';
import { minimumCount } from '../DrawStats';
import type { Identifiable } from '../Identifiable';
import type { DrawCandidates, DrawStrategy } from './DrawStrategy';

/** Moins tirés : seuls les éléments au compteur minimal du pool sont candidats. */
export class LeastDrawnStrategy implements DrawStrategy {
  readonly mode = 'least';

  candidates<T extends Identifiable>(pool: readonly T[], state: CycleState): DrawCandidates<T> {
    const minCount = minimumCount(pool, state);
    return {
      list: pool.filter((item) => countOf(state, item.id) === minCount),
      startsNewCycle: false,
    };
  }

  usedAfterDraw(used: readonly string[]): readonly string[] {
    return used;
  }
}
