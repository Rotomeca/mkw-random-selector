import type { Course } from '../domain/Course';
import type { DrawPlan, DrawService } from '../domain/DrawService';
import { selectPool } from '../domain/DrawSettings';
import type { Identifiable } from '../domain/Identifiable';
import type { Rally } from '../domain/Rally';
import type { Random } from '../domain/Random';
import { buildRoulette, COURSE_ROULETTE, RALLY_ROULETTE, type RouletteProfile } from '../domain/RouletteSequence';
import type { AppState, DrawKind } from './AppState';
import type { CancelTask, Haptics, MotionPreference, Scheduler, SoundPlayer } from './ports';
import type { Store } from './Store';

export interface DrawControllerDeps {
  readonly store: Store<AppState>;
  readonly courses: readonly Course[];
  readonly rallies: readonly Rally[];
  readonly drawService: DrawService;
  readonly random: Random;
  readonly scheduler: Scheduler;
  readonly haptics: Haptics;
  readonly sound: SoundPlayer;
  readonly motion: MotionPreference;
}

const SETTLE_DELAY_MS = 380;
const NOTICE_DURATION_MS = 4000;
const COURSE_ANNOUNCE_DURATION_MS = 5000;
const RALLY_ANNOUNCE_DURATION_MS = 6000;
const STEP_VIBRATION_MS = 6;
const RESULT_VIBRATION_PATTERN: readonly number[] = [20, 40, 60];

/** Un tirage décidé, prêt pour la roulette puis la validation, quel que soit son type. */
interface PlannedDraw {
  readonly kind: DrawKind;
  readonly target: Identifiable;
  readonly candidates: readonly Identifiable[];
  readonly pool: readonly Identifiable[];
  readonly startsNewCycle: boolean;
  readonly profile: RouletteProfile;
  /** Enregistre le tirage dans l'état (compteurs, cycle, historique, élément choisi). */
  readonly commit: (state: AppState) => AppState;
}

/** Orchestre un tirage : choix de la cible, roulette, puis validation. */
export class DrawController {
  private pendingTasks: CancelTask[] = [];
  private cancelNotice: CancelTask | null = null;
  private cancelAnnounce: CancelTask | null = null;

  constructor(private readonly deps: DrawControllerDeps) {}

  /** Tire un circuit. */
  draw(): void {
    this.start('course');
  }

  /** Tire un rallye (mode Survie). */
  drawRally(): void {
    this.start('rally');
  }

  /** Tirage déclenché par une secousse : un rallye dans la vue Survie, un circuit ailleurs ; ignoré si l'utilisateur est occupé. */
  drawFromShake(): void {
    const { roulette, settingsOpen, pendingImport, selecting, view } = this.deps.store.state;
    if (roulette.spinning || settingsOpen || pendingImport !== null || selecting) return;
    if (view === 'survie') this.drawRally();
    else this.draw();
  }

  dispose(): void {
    this.deps.sound.stopRoulette();
    this.cancelPending();
    this.cancelNotice?.();
    this.cancelAnnounce?.();
  }

  private start(kind: DrawKind): void {
    const { store, motion } = this.deps;
    const { roulette, settings, selecting } = store.state;
    if (roulette.spinning || selecting) return;
    if (settings.sound) this.deps.sound.unlock();
    this.closeAnnounce();

    const draw = kind === 'rally' ? this.planRally() : this.planCourse();
    // Un tirage de rallye montre l'onglet Survie, un tirage de circuit l'onglet Circuits.
    store.patch({ view: kind === 'rally' ? 'survie' : 'circuits' });

    if (motion.prefersReducedMotion()) {
      this.complete(draw, false);
      return;
    }
    this.spin(draw);
  }

  private planCourse(): PlannedDraw {
    const { store, drawService, courses } = this.deps;
    const { settings, draw } = store.state;
    const pool = selectPool(courses, settings);
    const plan: DrawPlan<Course> = drawService.plan(pool, draw, settings.mode);
    return {
      kind: 'course',
      target: plan.target,
      candidates: plan.candidates,
      pool,
      startsNewCycle: plan.startsNewCycle,
      profile: COURSE_ROULETTE,
      commit: (state) => ({
        ...state,
        draw: drawService.commit(state.draw, plan, state.settings.mode),
        pickedId: plan.target.id,
      }),
    };
  }

  private planRally(): PlannedDraw {
    const { store, drawService, rallies } = this.deps;
    const { settings, rally } = store.state;
    const plan: DrawPlan<Rally> = drawService.plan(rallies, rally, settings.mode);
    return {
      kind: 'rally',
      target: plan.target,
      candidates: plan.candidates,
      pool: rallies,
      startsNewCycle: plan.startsNewCycle,
      profile: RALLY_ROULETTE,
      commit: (state) => ({
        ...state,
        rally: drawService.commitRally(state.rally, plan, state.settings.mode),
        pickedRallyId: plan.target.id,
      }),
    };
  }

  private spin(draw: PlannedDraw): void {
    const { store, random, scheduler, haptics, sound } = this.deps;
    const withSound = store.state.settings.sound;
    const timeline = withSound ? sound.rouletteTimeline() ?? undefined : undefined;
    const steps = buildRoulette({
      candidates: draw.candidates,
      pool: draw.pool,
      target: draw.target,
      random,
      profile: draw.profile,
      timeline,
    });
    const first = steps[0];
    const last = steps[steps.length - 1];
    if (!first || !last) return;

    this.cancelPending();
    store.update((state) => ({
      ...state,
      notice: null,
      roulette: { spinning: true, kind: draw.kind, hitId: first.itemId },
    }));

    if (withSound) sound.startRoulette(last.atMs + SETTLE_DELAY_MS);

    steps.forEach((step, index) => {
      this.pendingTasks.push(
        scheduler.schedule(() => {
          if (withSound) sound.tick(index / Math.max(1, steps.length - 1));
          store.update((state) => ({ ...state, roulette: { spinning: true, kind: draw.kind, hitId: step.itemId } }));
          if (step.vibrates) haptics.vibrate(STEP_VIBRATION_MS);
          if (index === steps.length - 1) {
            this.pendingTasks.push(scheduler.schedule(() => this.complete(draw, true), SETTLE_DELAY_MS));
          }
        }, step.atMs),
      );
    });
  }

  private complete(draw: PlannedDraw, animated: boolean): void {
    const { store, haptics, sound } = this.deps;
    if (animated) haptics.vibrate(RESULT_VIBRATION_PATTERN);
    if (store.state.settings.sound) sound.arrival();

    store.update((state) => ({
      ...draw.commit(state),
      roulette: { spinning: false, kind: null, hitId: null },
      announcing: state.settings.announce,
      lastKind: draw.kind,
      revealCount: state.revealCount + 1,
      notice: draw.startsNewCycle ? (draw.kind === 'rally' ? 'newRallyCycle' : 'newCycle') : null,
    }));
    this.pendingTasks = [];

    this.cancelNotice?.();
    this.cancelNotice = draw.startsNewCycle
      ? this.deps.scheduler.schedule(() => store.patch({ notice: null }), NOTICE_DURATION_MS)
      : null;

    if (store.state.announcing) {
      const duration = draw.kind === 'rally' ? RALLY_ANNOUNCE_DURATION_MS : COURSE_ANNOUNCE_DURATION_MS;
      this.cancelAnnounce = this.deps.scheduler.schedule(() => store.patch({ announcing: false }), duration);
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
