import type { Course } from './Course';
import type { DrawMode } from './DrawSettings';
import { recordDraw, type CycleState, type DrawState } from './DrawState';
import type { Identifiable } from './Identifiable';
import { pickOne, type Random } from './Random';
import type { Rally } from './Rally';
import { recordRallyDraw, type RallyDrawState } from './RallyDrawState';
import type { StrategyRegistry } from './strategies/StrategyRegistry';

/** Résultat d'un tirage décidé mais pas encore enregistré (la roulette tourne entre les deux). */
export interface DrawPlan<T extends Identifiable = Course> {
  readonly target: T;
  readonly candidates: readonly T[];
  readonly startsNewCycle: boolean;
}

export class DrawService {
  constructor(
    private readonly strategies: StrategyRegistry,
    private readonly random: Random = Math.random,
  ) {}

  /** Choisit la cible, uniformément parmi les candidats du mode (circuits comme rallyes). */
  plan<T extends Identifiable>(pool: readonly T[], state: CycleState, mode: DrawMode): DrawPlan<T> {
    const { list, startsNewCycle } = this.strategies.get(mode).candidates(pool, state);
    const target = pickOne(this.random, list);
    return { target, candidates: list, startsNewCycle };
  }

  /** Enregistre le tirage d'un circuit : compteurs, cycle (`used`), historique. */
  commit(state: DrawState, plan: DrawPlan<Course>, mode: DrawMode): DrawState {
    return recordDraw(state, plan.target.id, this.usedAfter(state, plan, mode));
  }

  /** Enregistre le tirage d'un rallye, dans ses propres compteurs. */
  commitRally(state: RallyDrawState, plan: DrawPlan<Rally>, mode: DrawMode): RallyDrawState {
    return recordRallyDraw(state, plan.target.id, this.usedAfter(state, plan, mode));
  }

  private usedAfter(state: CycleState, plan: DrawPlan<Identifiable>, mode: DrawMode): readonly string[] {
    return this.strategies.get(mode).usedAfterDraw(state.used, plan.target.id, plan.startsNewCycle);
  }
}
