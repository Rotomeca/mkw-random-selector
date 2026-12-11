import type { Identifiable } from '../Identifiable';
import type { DrawCandidates, DrawStrategy } from './DrawStrategy';

/** Aléatoire : tout le pool est candidat, un élément peut sortir deux fois de suite. */
export class PureStrategy implements DrawStrategy {
  readonly mode = 'pure';

  candidates<T extends Identifiable>(pool: readonly T[]): DrawCandidates<T> {
    return { list: pool, startsNewCycle: false };
  }

  usedAfterDraw(used: readonly string[]): readonly string[] {
    return used;
  }
}
