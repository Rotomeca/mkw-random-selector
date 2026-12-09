import type { Course } from '../Course';
import type { DrawMode } from '../DrawSettings';
import type { DrawState } from '../DrawState';

export interface DrawCandidates {
  readonly list: readonly Course[];
  /** Vrai quand tout le pool a été tiré : un nouveau cycle commence. */
  readonly startsNewCycle: boolean;
}

export interface DrawStrategy {
  readonly mode: DrawMode;
  candidates(pool: readonly Course[], state: DrawState): DrawCandidates;
  /** Nouvelle liste `used` après le tirage de `courseId`. */
  usedAfterDraw(used: readonly string[], courseId: string, startsNewCycle: boolean): readonly string[];
}
