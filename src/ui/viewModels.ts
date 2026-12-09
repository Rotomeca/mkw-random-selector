import type { AppState, View } from '../application/AppState';
import type { Catalog } from '../domain/Catalog';
import type { Challenge } from '../domain/Challenge';
import type { Course } from '../domain/Course';
import { selectCategoryPool, selectPool, TOGGLEABLE_CATEGORIES, type DrawMode, type ToggleableCategory } from '../domain/DrawSettings';
import { isFromLatestUpdate, isNew } from '../domain/isNew';
import { countOf } from '../domain/DrawState';
import { computeStats } from '../domain/DrawStats';
import {
  APP_LABELS,
  CATEGORY_LABELS,
  MODE_LABELS,
  categoryBadge,
  challengeLabel,
  drawnTimesLabel,
  newCoursesLine,
  excludedLine,
  poolLine,
  tileLabel,
  importConfirmText,
  noticeText,
  statLine,
  summaryLine,
  totalLine,
} from './Labels';

export interface HeaderViewModel {
  readonly summary: string;
}

export interface StageViewModel {
  readonly course: Course | null;
  readonly spinning: boolean;
  readonly revealed: boolean;
  readonly kicker: string;
  readonly name: string;
  /** Badges de coupe, de compteur et de catégorie ; `null` quand ils sont masqués. */
  readonly meta: {
    readonly cup: string;
    readonly count: string;
    readonly category: string | null;
    /** Premier tirage d'un circuit de la dernière mise à jour : remplace le badge de catégorie. */
    readonly isNew: boolean;
  } | null;
  /** Texte annoncé aux lecteurs d'écran une fois le tirage validé. */
  readonly announcement: string;
  /** Défi du tirage (« Défi : … ») ; `null` s'il n'y en a pas. */
  readonly challenge: string | null;
}

export interface TileViewModel {
  readonly course: Course;
  readonly count: string | null;
  readonly hit: boolean;
  readonly picked: boolean;
  readonly done: boolean;
  readonly out: boolean;
  readonly excluded: boolean;
  readonly isNew: boolean;
  readonly selecting: boolean;
  /** Gestes impossibles pendant la roulette. */
  readonly locked: boolean;
  readonly label: string;
}

export interface GridViewModel {
  readonly poolLine: string;
  readonly selecting: boolean;
  /** « N nouveaux circuits à découvrir » ; `null` quand il n'y en a plus. */
  readonly newLine: string | null;
  /** Astuce sur l'appui long, tant que rien n'est exclu. */
  readonly showTip: boolean;
  readonly tiles: readonly TileViewModel[];
}

export interface HistoryItemViewModel {
  readonly course: Course;
  readonly num: string;
  readonly challenge: string | null;
}

export interface SwitchViewModel {
  readonly category: ToggleableCategory;
  readonly label: string;
  readonly checked: boolean;
}

export interface SettingsViewModel {
  readonly open: boolean;
  readonly mode: DrawMode;
  readonly help: string;
  readonly switches: readonly SwitchViewModel[];
  readonly statLine: string;
  readonly totalLine: string;
  readonly busy: boolean;
  readonly selecting: boolean;
  readonly challenges: boolean;
  readonly sound: boolean;
  readonly announce: boolean;
  readonly shake: boolean;
  readonly wakeLock: boolean;
  /** Nombre de circuits exclus, tous réglages confondus ; 0 masque la ligne. */
  readonly excludedLine: string | null;
}

export interface AnnounceViewModel {
  readonly course: Course;
  readonly name: string;
  readonly cup: string;
  readonly isNew: boolean;
  readonly challenge: string | null;
}

export interface AppViewModel {
  readonly view: View;
  readonly busy: boolean;
  /** Le bouton principal sert à terminer la sélection plutôt qu'à tirer. */
  readonly finishing: boolean;
  readonly notice: string | null;
  readonly header: HeaderViewModel;
  readonly stage: StageViewModel;
  readonly grid: GridViewModel;
  readonly history: readonly HistoryItemViewModel[];
  readonly settings: SettingsViewModel;
  /** Annonce plein écran ; `null` quand elle est fermée. */
  readonly announce: AnnounceViewModel | null;
  /** Texte de la confirmation d'import ; `null` quand aucune confirmation n'est attendue. */
  readonly confirmText: string | null;
}

function announcement(course: Course, challenge: string | null): string {
  const base = `${APP_LABELS.resultLabel} : ${course.name}`;
  return challenge ? `${base}. ${challenge}` : base;
}

/** Transforme l'état de l'application en données prêtes à afficher : les vues n'ont rien à calculer. */
export class ViewModelFactory {
  private readonly challenges: ReadonlyMap<string, Challenge>;

  constructor(
    private readonly catalog: Catalog,
    challenges: readonly Challenge[] = [],
  ) {
    this.challenges = new Map(challenges.map((challenge) => [challenge.id, challenge]));
  }

  create(state: AppState): AppViewModel {
    const categoryPool = selectCategoryPool(this.catalog.courses, state.settings);
    const pool = selectPool(this.catalog.courses, state.settings);
    const stats = computeStats(pool, state.draw);
    const newCount = categoryPool.filter(
      (course) => isNew(course, state.draw.counts, this.catalog.latestUpdate) && !state.settings.excluded.includes(course.id),
    ).length;
    const { mode } = state.settings;
    const busy = state.roulette.spinning;

    const stage = this.stage(state);
    return {
      view: state.view,
      busy,
      finishing: state.selecting,
      notice: state.notice === null ? null : noticeText(state.notice, this.noticeDetail(state)),
      announce: this.announce(state, stage),
      confirmText: state.pendingImport ? importConfirmText(state.pendingImport.draw.total) : null,
      header: { summary: summaryLine(mode, stats, state.settings.challenges) },
      stage,
      grid: {
        poolLine: poolLine(pool.length, categoryPool.length - pool.length),
        selecting: state.selecting,
        newLine: newCount > 0 ? newCoursesLine(newCount) : null,
        showTip: !state.selecting && state.settings.excluded.length === 0,
        tiles: this.tiles(state, categoryPool, stats.minCount),
      },
      history: this.history(state),
      settings: {
        open: state.settingsOpen,
        mode,
        help: MODE_LABELS[mode].help,
        switches: TOGGLEABLE_CATEGORIES.map((category) => ({
          category,
          label: `${CATEGORY_LABELS[category].switchLabel} (${this.catalog.countIn(category)})`,
          checked: state.settings[category],
        })),
        statLine: statLine(mode, stats),
        totalLine: totalLine(state.draw.total),
        busy,
        selecting: state.selecting,
        challenges: state.settings.challenges,
        sound: state.settings.sound,
        announce: state.settings.announce,
        shake: state.settings.shake,
        wakeLock: state.settings.wakeLock,
        excludedLine: state.settings.excluded.length > 0 ? excludedLine(state.settings.excluded.length) : null,
      },
    };
  }

  private stage(state: AppState): StageViewModel {
    const spinning = state.roulette.spinning;
    const course = this.catalog.find(spinning ? state.roulette.hitId : state.pickedId) ?? null;
    const showMeta = course !== null && !spinning;
    const firstDrawOfNew =
      showMeta && isFromLatestUpdate(course, this.catalog.latestUpdate) && countOf(state.draw, course.id) <= 1;
    const challengeEntry = this.challenges.get(state.pickedChallengeId ?? '');
    const challenge = showMeta && challengeEntry ? challengeLabel(challengeEntry.label) : null;
    return {
      course,
      spinning,
      revealed: !spinning && course !== null && state.revealCount > 0,
      kicker: spinning ? APP_LABELS.stageSpinning : course ? APP_LABELS.stageResult : APP_LABELS.stageIdle,
      name: course?.name ?? APP_LABELS.stageEmptyName,
      meta: showMeta
        ? {
            cup: course.cup,
            count: drawnTimesLabel(countOf(state.draw, course.id)),
            category: firstDrawOfNew ? null : categoryBadge(course.category),
            isNew: firstDrawOfNew,
          }
        : null,
      challenge,
      announcement: !spinning && course ? announcement(course, challenge) : '',
    };
  }

  private announce(state: AppState, stage: StageViewModel): AnnounceViewModel | null {
    if (!state.announcing || stage.course === null || stage.meta === null) return null;
    return {
      course: stage.course,
      name: stage.name,
      cup: stage.meta.cup,
      isNew: stage.meta.isNew,
      challenge: stage.challenge,
    };
  }

  /** Le nom du circuit pour les messages d'exclusion, tel quel pour les autres. */
  private noticeDetail(state: AppState): string | null {
    const isCourseNotice = state.notice === 'excluded' || state.notice === 'reinstated';
    return isCourseNotice ? (this.catalog.find(state.noticeDetail)?.name ?? null) : state.noticeDetail;
  }

  private tiles(
    state: AppState,
    categoryPool: readonly Course[],
    minCount: number,
  ): TileViewModel[] {
    const used = new Set(state.draw.used);
    const excludedIds = new Set(state.settings.excluded);
    const { mode } = state.settings;
    return categoryPool.map((course) => {
      const excluded = excludedIds.has(course.id);
      const count = countOf(state.draw, course.id);
      const hit = state.roulette.hitId === course.id;
      return {
        course,
        count: count > 0 ? `×${count}` : null,
        hit,
        picked: !hit && !state.roulette.spinning && state.pickedId === course.id,
        done: !excluded && mode === 'unique' && used.has(course.id),
        out: !excluded && mode === 'least' && count > minCount,
        excluded,
        isNew: !excluded && isNew(course, state.draw.counts, this.catalog.latestUpdate),
        selecting: state.selecting,
        locked: state.roulette.spinning,
        label: tileLabel(course.name, excluded, state.selecting),
      };
    });
  }

  private history(state: AppState): HistoryItemViewModel[] {
    return state.draw.history.flatMap((entry) => {
      const course = this.catalog.find(entry.id);
      const challenge = this.challenges.get(entry.challengeId ?? '');
      return course
        ? [{ course, num: `#${entry.num}`, challenge: challenge ? challengeLabel(challenge.label) : null }]
        : [];
    });
  }
}
