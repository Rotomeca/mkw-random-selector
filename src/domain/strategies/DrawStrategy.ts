import type { DrawMode } from '../DrawSettings';
import type { CycleState } from '../DrawState';
import type { Identifiable } from '../Identifiable';

export interface DrawCandidates<T extends Identifiable> {
  readonly list: readonly T[];
  /** Vrai quand tout le pool a été tiré : un nouveau cycle commence. */
  readonly startsNewCycle: boolean;
}

/** Une stratégie sert aussi bien aux circuits qu'aux rallyes : elle ne lit que `id`, les compteurs et `used`. */
export interface DrawStrategy {
  readonly mode: DrawMode;
  candidates<T extends Identifiable>(pool: readonly T[], state: CycleState): DrawCandidates<T>;
  /** Nouvelle liste `used` après le tirage de `id`. */
  usedAfterDraw(used: readonly string[], id: string, startsNewCycle: boolean): readonly string[];
}
