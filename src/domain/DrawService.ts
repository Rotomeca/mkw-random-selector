import type { Course } from './Course';
import type { DrawMode } from './DrawSettings';
import { recordDraw, type DrawState } from './DrawState';
import { pickOne, type Random } from './Random';
import type { StrategyRegistry } from './strategies/StrategyRegistry';

/** Résultat d'un tirage décidé mais pas encore enregistré (la roulette tourne entre les deux). */
export interface DrawPlan {
  readonly target: Course;
  readonly candidates: readonly Course[];
  readonly startsNewCycle: boolean;
}

export class DrawService {
  constructor(
    private readonly strategies: StrategyRegistry,
    private readonly random: Random = Math.random,
  ) {}

  /** Choisit la cible, uniformément parmi les candidats du mode. */
  plan(pool: readonly Course[], state: DrawState, mode: DrawMode): DrawPlan {
    const { list, startsNewCycle } = this.strategies.get(mode).candidates(pool, state);
    const target = pickOne(this.random, list);
    return { target, candidates: list, startsNewCycle };
  }

  /** Enregistre le tirage : compteurs, cycle (`used`), historique. */
  commit(state: DrawState, plan: DrawPlan, mode: DrawMode): DrawState {
    const used = this.strategies
      .get(mode)
      .usedAfterDraw(state.used, plan.target.id, plan.startsNewCycle);
    return recordDraw(state, plan.target.id, used);
  }
}
