import type { Course } from '../Course';
import { countOf, type DrawState } from '../DrawState';
import { minimumCount } from '../DrawStats';
import type { DrawCandidates, DrawStrategy } from './DrawStrategy';

/** Moins tirés : seuls les circuits au compteur minimal du pool sont candidats. */
export class LeastDrawnStrategy implements DrawStrategy {
  readonly mode = 'least';

  candidates(pool: readonly Course[], state: DrawState): DrawCandidates {
    const minCount = minimumCount(pool, state);
    return {
      list: pool.filter((course) => countOf(state, course.id) === minCount),
      startsNewCycle: false,
    };
  }

  usedAfterDraw(used: readonly string[]): readonly string[] {
    return used;
  }
}
