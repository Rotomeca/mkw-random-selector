import type { Course } from '../Course';
import type { DrawState } from '../DrawState';
import type { DrawCandidates, DrawStrategy } from './DrawStrategy';

/** Sans doublon : aucun circuit ne revient avant que tout le pool soit passé. */
export class UniqueStrategy implements DrawStrategy {
  readonly mode = 'unique';

  candidates(pool: readonly Course[], state: DrawState): DrawCandidates {
    const used = new Set(state.used);
    const remaining = pool.filter((course) => !used.has(course.id));
    return remaining.length > 0
      ? { list: remaining, startsNewCycle: false }
      : { list: pool, startsNewCycle: true };
  }

  usedAfterDraw(used: readonly string[], courseId: string, startsNewCycle: boolean): readonly string[] {
    return startsNewCycle ? [courseId] : [...used, courseId];
  }
}
