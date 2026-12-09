import type { Challenge } from './Challenge';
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
  /** Défi associé au tirage ; `null` si l'option est désactivée (ou si aucun défi n'existe). */
  readonly challenge: Challenge | null;
}

export class DrawService {
  constructor(
    private readonly strategies: StrategyRegistry,
    private readonly random: Random = Math.random,
    private readonly challenges: readonly Challenge[] = [],
  ) {}

  /** Choisit la cible, uniformément parmi les candidats du mode, puis un défi si demandé (même aléa injecté). */
  plan(pool: readonly Course[], state: DrawState, mode: DrawMode, withChallenge = false): DrawPlan {
    const { list, startsNewCycle } = this.strategies.get(mode).candidates(pool, state);
    const target = pickOne(this.random, list);
    const challenge = withChallenge && this.challenges.length > 0 ? pickOne(this.random, this.challenges) : null;
    return { target, candidates: list, startsNewCycle, challenge };
  }

  /** Enregistre le tirage : compteurs, cycle (`used`), historique. */
  commit(state: DrawState, plan: DrawPlan, mode: DrawMode): DrawState {
    const used = this.strategies
      .get(mode)
      .usedAfterDraw(state.used, plan.target.id, plan.startsNewCycle);
    return recordDraw(state, plan.target.id, used, plan.challenge?.id);
  }
}
