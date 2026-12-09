import type { Course } from '../Course';
import type { DrawCandidates, DrawStrategy } from './DrawStrategy';

/** Aléatoire : tout le pool est candidat, un circuit peut sortir deux fois de suite. */
export class PureStrategy implements DrawStrategy {
  readonly mode = 'pure';

  candidates(pool: readonly Course[]): DrawCandidates {
    return { list: pool, startsNewCycle: false };
  }

  usedAfterDraw(used: readonly string[]): readonly string[] {
    return used;
  }
}
