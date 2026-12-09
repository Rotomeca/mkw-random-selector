import type { Course } from '../domain/Course';
import type { DrawPlan, DrawService } from '../domain/DrawService';
import { selectPool } from '../domain/DrawSettings';
import { buildRoulette } from '../domain/RouletteSequence';
import type { Random } from '../domain/Random';
import type { AppState } from './AppState';
import type { CancelTask, Haptics, MotionPreference, Scheduler, SoundPlayer } from './ports';
import type { Store } from './Store';

export interface DrawControllerDeps {
  readonly store: Store<AppState>;
  readonly courses: readonly Course[];
  readonly drawService: DrawService;
  readonly random: Random;
  readonly scheduler: Scheduler;
  readonly haptics: Haptics;
  readonly sound: SoundPlayer;
  readonly motion: MotionPreference;
}

const SETTLE_DELAY_MS = 380;
const NOTICE_DURATION_MS = 4000;
const ANNOUNCE_DURATION_MS = 5000;
const STEP_VIBRATION_MS = 6;
const RESULT_VIBRATION_PATTERN: readonly number[] = [20, 40, 60];

/** Orchestre un tirage : choix de la cible, roulette, puis validation. */
export class DrawController {
  private pendingTasks: CancelTask[] = [];
  private cancelNotice: CancelTask | null = null;
  private cancelAnnounce: CancelTask | null = null;

  constructor(private readonly deps: DrawControllerDeps) {}

  draw(): void {
    const { store, drawService, courses, motion } = this.deps;
    const { roulette, settings, draw, selecting } = store.state;
    if (roulette.spinning || selecting) return;
    if (settings.sound) this.deps.sound.unlock();
    this.closeAnnounce();

    const pool = selectPool(courses, settings);
    const plan = drawService.plan(pool, draw, settings.mode, settings.challenges);

    if (motion.prefersReducedMotion()) {
      this.complete(plan, false);
      return;
    }
    this.spin(plan, pool);
  }

  /** Tirage déclenché par une secousse : ignoré si l'utilisateur est occupé ailleurs. */
  drawFromShake(): void {
    const { roulette, settingsOpen, pendingImport, selecting } = this.deps.store.state;
    if (roulette.spinning || settingsOpen || pendingImport !== null || selecting) return;
    this.draw();
  }

  dispose(): void {
    this.deps.sound.stopRoulette();
    this.cancelPending();
    this.cancelNotice?.();
    this.cancelAnnounce?.();
  }

  private spin(plan: DrawPlan, pool: readonly Course[]): void {
    const { store, random, scheduler, haptics, sound } = this.deps;
    const withSound = store.state.settings.sound;
    const timeline = withSound ? sound.rouletteTimeline() ?? undefined : undefined;
    const steps = buildRoulette({ candidates: plan.candidates, pool, target: plan.target, random, timeline });
    const first = steps[0];
    const last = steps[steps.length - 1];
    if (!first || !last) return;

    this.cancelPending();
    store.update((state) => ({
      ...state,
      view: 'circuits',
      notice: null,
      pickedChallengeId: null,
      roulette: { spinning: true, hitId: first.courseId },
    }));

    if (withSound) sound.startRoulette(last.atMs + SETTLE_DELAY_MS);

    steps.forEach((step, index) => {
      this.pendingTasks.push(
        scheduler.schedule(() => {
          if (withSound) sound.tick(index / Math.max(1, steps.length - 1));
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
    const { store, drawService, haptics, sound } = this.deps;
    if (animated) haptics.vibrate(RESULT_VIBRATION_PATTERN);
    if (store.state.settings.sound) sound.arrival();

    store.update((state) => ({
      ...state,
      draw: drawService.commit(state.draw, plan, state.settings.mode),
      roulette: { spinning: false, hitId: null },
      announcing: state.settings.announce,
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

    if (store.state.announcing) {
      this.cancelAnnounce = this.deps.scheduler.schedule(() => store.patch({ announcing: false }), ANNOUNCE_DURATION_MS);
    }
  }

  /** Ferme l'annonce plein écran en cours (nouveau tirage) et annule sa fermeture automatique. */
  private closeAnnounce(): void {
    this.cancelAnnounce?.();
    this.cancelAnnounce = null;
    this.deps.store.patch({ announcing: false });
  }

  private cancelPending(): void {
    this.pendingTasks.forEach((cancel) => cancel());
    this.pendingTasks = [];
  }
}
