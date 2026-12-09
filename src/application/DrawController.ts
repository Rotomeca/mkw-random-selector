import type { Course } from '../domain/Course';
import type { DrawPlan, DrawService } from '../domain/DrawService';
import { selectPool } from '../domain/DrawSettings';
import { buildRoulette } from '../domain/RouletteSequence';
import type { Random } from '../domain/Random';
import type { AppState } from './AppState';
import type { CancelTask, Haptics, MotionPreference, Scheduler } from './ports';
import type { Store } from './Store';

export interface DrawControllerDeps {
  readonly store: Store<AppState>;
  readonly courses: readonly Course[];
  readonly drawService: DrawService;
  readonly random: Random;
  readonly scheduler: Scheduler;
  readonly haptics: Haptics;
  readonly motion: MotionPreference;
}

const SETTLE_DELAY_MS = 380;
const NOTICE_DURATION_MS = 4000;
const STEP_VIBRATION_MS = 6;
const RESULT_VIBRATION_PATTERN: readonly number[] = [20, 40, 60];

/** Orchestre un tirage : choix de la cible, roulette, puis validation. */
export class DrawController {
  private pendingTasks: CancelTask[] = [];
  private cancelNotice: CancelTask | null = null;

  constructor(private readonly deps: DrawControllerDeps) {}

  draw(): void {
    const { store, drawService, courses, motion } = this.deps;
    const { roulette, settings, draw, selecting } = store.state;
    if (roulette.spinning || selecting) return;

    const pool = selectPool(courses, settings);
    const plan = drawService.plan(pool, draw, settings.mode, settings.challenges);

    if (motion.prefersReducedMotion()) {
      this.complete(plan, false);
      return;
    }
    this.spin(plan, pool);
  }

  dispose(): void {
    this.cancelPending();
    this.cancelNotice?.();
  }

  private spin(plan: DrawPlan, pool: readonly Course[]): void {
    const { store, random, scheduler, haptics } = this.deps;
    const steps = buildRoulette({ candidates: plan.candidates, pool, target: plan.target, random });
    const first = steps[0];
    if (!first) return;

    this.cancelPending();
    store.update((state) => ({
      ...state,
      view: 'circuits',
      notice: null,
      pickedChallengeId: null,
      roulette: { spinning: true, hitId: first.courseId },
    }));

    steps.forEach((step, index) => {
      this.pendingTasks.push(
        scheduler.schedule(() => {
          store.update((state) => ({ ...state, roulette: { spinning: true, hitId: step.courseId } }));
          if (step.vibrates) haptics.vibrate(STEP_VIBRATION_MS);
          if (index === steps.length - 1) {
            this.pendingTasks.push(scheduler.schedule(() => this.complete(plan, true), SETTLE_DELAY_MS));
          }
        }, step.atMs),
      );
    });
  }

  private complete(plan: DrawPlan, animated: boolean): void {
    const { store, drawService, haptics } = this.deps;
    if (animated) haptics.vibrate(RESULT_VIBRATION_PATTERN);

    store.update((state) => ({
      ...state,
      draw: drawService.commit(state.draw, plan, state.settings.mode),
      roulette: { spinning: false, hitId: null },
      pickedId: plan.target.id,
      pickedChallengeId: plan.challenge?.id ?? null,
      revealCount: state.revealCount + 1,
      notice: plan.startsNewCycle ? 'newCycle' : null,
    }));
    this.pendingTasks = [];

    this.cancelNotice?.();
    this.cancelNotice = plan.startsNewCycle
      ? this.deps.scheduler.schedule(() => store.patch({ notice: null }), NOTICE_DURATION_MS)
      : null;
  }

  private cancelPending(): void {
    this.pendingTasks.forEach((cancel) => cancel());
    this.pendingTasks = [];
  }
}
