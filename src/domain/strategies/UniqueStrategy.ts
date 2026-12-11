import type { CycleState } from '../DrawState';
import type { Identifiable } from '../Identifiable';
import type { DrawCandidates, DrawStrategy } from './DrawStrategy';

/** Sans doublon : aucun élément ne revient avant que tout le pool soit passé. */
export class UniqueStrategy implements DrawStrategy {
  readonly mode = 'unique';

  candidates<T extends Identifiable>(pool: readonly T[], state: CycleState): DrawCandidates<T> {
    const used = new Set(state.used);
    const remaining = pool.filter((item) => !used.has(item.id));
    return remaining.length > 0
      ? { list: remaining, startsNewCycle: false }
      : { list: pool, startsNewCycle: true };
  }

  usedAfterDraw(used: readonly string[], id: string, startsNewCycle: boolean): readonly string[] {
    return startsNewCycle ? [id] : [...used, id];
  }
}
