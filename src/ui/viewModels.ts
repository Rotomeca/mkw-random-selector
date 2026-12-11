import type { AppState, DrawKind, View } from '../application/AppState';
import type { Catalog } from '../domain/Catalog';
import type { Course } from '../domain/Course';
import type { Rally } from '../domain/Rally';
import type { RallyCatalog } from '../domain/RallyCatalog';
import { selectCategoryPool, selectPool, TOGGLEABLE_CATEGORIES, type DrawMode, type ToggleableCategory } from '../domain/DrawSettings';
import { isFromLatestUpdate, isNew } from '../domain/isNew';
import { countOf } from '../domain/DrawState';
import type { CourseScene } from '../domain/Course';
import { computeStats, type DrawStats } from '../domain/DrawStats';
import {
  APP_LABELS,
  CATEGORY_LABELS,
  MODE_LABELS,
  categoryBadge,
  drawnTimesLabel,
  newCoursesLine,
  newRalliesLine,
  rallyStatLine,
  rallyVersionLabel,
  routeLine,
  stopLabel,
  excludedLine,
  poolLine,
  tileLabel,
  importConfirmText,
  noticeText,
  statLine,
  summaryLine,
  totalLine,
} from './Labels';
import type { DrawButtonModel } from './DrawButton';
import type { RallyVisualData } from './RallyVisual';
import { stripBackground } from './sceneStyle';

/** Titre de page du bureau : change avec l'onglet (circuits ou rallyes). */
export interface PageHeaderViewModel {
  readonly kicker: string;
  readonly title: string;
  readonly note: string;
}

export interface HeaderViewModel {
  readonly summary: string;
  readonly page: PageHeaderViewModel;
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
  /** Bouton principal et ligne de statistiques de la carte (bureau). */
  readonly draw: DrawButtonModel;
  readonly statLine: string;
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

export interface RallyStageViewModel {
  readonly rally: RallyVisualData | null;
  readonly spinning: boolean;
  readonly revealed: boolean;
  readonly kicker: string;
  readonly name: string;
  /** Parcours complet « A → B → … → F » ; vide tant qu'aucun rallye n'est affiché. */
  readonly route: string;
  /** Badges ; `null` quand ils sont masqués. */
  readonly meta: {
    readonly badge: string;
    readonly count: string;
    /** Premier tirage d'un rallye de la dernière mise à jour. */
    readonly isNew: boolean;
  } | null;
  readonly hint: string;
  readonly announcement: string;
  /** Les 6 étapes, affichées sous le bandeau sur bureau. */
  readonly stops: readonly RallyStopViewModel[];
  readonly draw: DrawButtonModel;
  readonly statLine: string;
}

export interface RallyTileViewModel {
  readonly rally: RallyVisualData;
  /** « Départ → Arrivée ». */
  readonly ends: string;
  readonly version: string;
  readonly count: string | null;
  readonly hit: boolean;
  readonly picked: boolean;
  readonly done: boolean;
  readonly out: boolean;
  readonly isNew: boolean;
}

export interface RallyGridViewModel {
  readonly statLine: string;
  /** « N nouveaux rallyes à découvrir » ; `null` quand il n'y en a plus. */
  readonly newLine: string | null;
  readonly tiles: readonly RallyTileViewModel[];
}

export interface RallyHistoryItemViewModel {
  readonly rally: RallyVisualData;
  readonly route: string;
  readonly num: string;
}

export interface HistoryItemViewModel {
  readonly course: Course;
  readonly num: string;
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
  readonly sound: boolean;
  readonly announce: boolean;
  readonly shake: boolean;
  readonly wakeLock: boolean;
  /** Nombre de circuits exclus, tous réglages confondus ; 0 masque la ligne. */
  readonly excludedLine: string | null;
}

export interface CourseAnnounceViewModel {
  readonly kind: 'course';
  readonly course: Course;
  readonly name: string;
  readonly cup: string;
  readonly isNew: boolean;
}

export interface RallyStopViewModel {
  readonly label: string;
  readonly name: string;
  readonly scene: CourseScene | null;
  /** Capture du circuit (chemin relatif à la base) ; `null` si le circuit est inconnu. */
  readonly image: string | null;
}

export interface RallyAnnounceViewModel {
  readonly kind: 'rally';
  readonly rally: RallyVisualData;
  readonly name: string;
  readonly badge: string;
  readonly isNew: boolean;
  readonly stops: readonly RallyStopViewModel[];
}

export type AnnounceViewModel = CourseAnnounceViewModel | RallyAnnounceViewModel;

export interface AppViewModel {
  readonly view: View;
  readonly busy: boolean;
  /** Le bouton principal sert à terminer la sélection plutôt qu'à tirer. */
  readonly finishing: boolean;
  readonly notice: string | null;
  readonly header: HeaderViewModel;
  readonly stage: StageViewModel;
  readonly rallyStage: RallyStageViewModel;
  readonly grid: GridViewModel;
  readonly history: readonly HistoryItemViewModel[];
  readonly rallyGrid: RallyGridViewModel;
  readonly rallyHistory: readonly RallyHistoryItemViewModel[];
  readonly settings: SettingsViewModel;
  /** Annonce plein écran ; `null` quand elle est fermée. */
  readonly announce: AnnounceViewModel | null;
  /** Texte de la confirmation d'import ; `null` quand aucune confirmation n'est attendue. */
  readonly confirmText: string | null;
}

function announcement(course: Course): string {
  return `${APP_LABELS.resultLabel} : ${course.name}`;
}

/** Transforme l'état de l'application en données prêtes à afficher : les vues n'ont rien à calculer. */
export class ViewModelFactory {
  private readonly visuals = new Map<string, RallyVisualData>();

  constructor(
    private readonly catalog: Catalog,
    private readonly rallies: RallyCatalog,
  ) {}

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
    const rallyStats = computeStats(this.rallies.rallies, state.rally);
    return {
      view: state.view,
      busy,
      finishing: state.selecting,
      notice: state.notice === null ? null : noticeText(state.notice, this.noticeDetail(state)),
      announce: this.announce(state, stage),
      confirmText: state.pendingImport
        ? importConfirmText(state.pendingImport.draw.total + state.pendingImport.rally.total)
        : null,
      header: { summary: summaryLine(mode, stats), page: this.pageHeader(state, summaryLine(mode, stats)) },
      stage: { ...stage, draw: this.drawModel(state, 'course'), statLine: statLine(mode, stats) },
      rallyStage: { ...this.rallyStage(state), draw: this.drawModel(state, 'rally'), statLine: rallyStatLine(mode, rallyStats) },
      rallyGrid: this.rallyGrid(state, rallyStats),
      rallyHistory: this.rallyHistory(state),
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
        totalLine: totalLine(state.draw.total, state.rally.total),
        busy,
        selecting: state.selecting,
        sound: state.settings.sound,
        announce: state.settings.announce,
        shake: state.settings.shake,
        wakeLock: state.settings.wakeLock,
        excludedLine: state.settings.excluded.length > 0 ? excludedLine(state.settings.excluded.length) : null,
      },
    };
  }

  private stage(state: AppState): Omit<StageViewModel, 'draw' | 'statLine'> {
    const spinning = state.roulette.spinning && state.roulette.kind === 'course';
    const course = this.catalog.find(spinning ? state.roulette.hitId : state.pickedId) ?? null;
    const showMeta = course !== null && !spinning;
    const firstDrawOfNew =
      showMeta && isFromLatestUpdate(course, this.catalog.latestUpdate) && countOf(state.draw, course.id) <= 1;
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
      announcement: !spinning && course ? announcement(course) : '',
    };
  }

  private announce(state: AppState, stage: Omit<StageViewModel, 'draw' | 'statLine'>): AnnounceViewModel | null {
    if (!state.announcing) return null;
    if (state.lastKind === 'rally') return this.rallyAnnounce(state);
    if (stage.course === null || stage.meta === null) return null;
    return { kind: 'course', course: stage.course, name: stage.name, cup: stage.meta.cup, isNew: stage.meta.isNew };
  }

  private rallyAnnounce(state: AppState): RallyAnnounceViewModel | null {
    const rally = this.rallies.find(state.pickedRallyId);
    if (!rally) return null;
    const stops = this.stops(rally);
    return {
      kind: 'rally',
      rally: this.visual(rally),
      name: rally.name,
      badge: APP_LABELS.rallyBadge,
      isNew: this.isFirstDrawOfNew(rally, countOf(state.rally, rally.id)),
      stops,
    };
  }

  private stops(rally: Rally): RallyStopViewModel[] {
    return rally.stops.map((id, index) => {
      const course = this.catalog.find(id);
      return { label: stopLabel(index, rally.stops.length), name: course?.name ?? id, scene: course?.scene ?? null, image: course?.image ?? null };
    });
  }

  private drawModel(state: AppState, kind: DrawKind): DrawButtonModel {
    return { busy: state.roulette.spinning, finishing: kind === 'course' && state.selecting, kind };
  }

  private pageHeader(state: AppState, summary: string): PageHeaderViewModel {
    return state.view === 'survie'
      ? { kicker: APP_LABELS.pageKickerRallies, title: APP_LABELS.pageTitleRallies, note: APP_LABELS.pageNoteRallies }
      : { kicker: APP_LABELS.pageKickerCourses, title: APP_LABELS.pageTitleCourses, note: summary };
  }

  private isFirstDrawOfNew(rally: Rally, count: number): boolean {
    return isFromLatestUpdate(rally, this.rallies.latestUpdate) && count <= 1;
  }

  /** Données de visuel d'un rallye, mises en cache : le bandeau ne change jamais. */
  private visual(rally: Rally): RallyVisualData {
    const cached = this.visuals.get(rally.id);
    if (cached) return cached;
    const scenes = rally.stops.flatMap((id) => {
      const course = this.catalog.find(id);
      return course ? [course.scene] : [];
    });
    const images = rally.stops.flatMap((id) => {
      const course = this.catalog.find(id);
      return course ? [course.image] : [];
    });
    const data = { id: rally.id, name: rally.name, strip: stripBackground(scenes), images };
    this.visuals.set(rally.id, data);
    return data;
  }

  private courseNames(rally: Rally): string[] {
    return rally.stops.map((id) => this.catalog.find(id)?.name ?? id);
  }

  private endsLine(rally: Rally): string {
    const names = this.courseNames(rally);
    return routeLine([names[0] ?? '', names[names.length - 1] ?? '']);
  }

  private rallyStage(state: AppState): Omit<RallyStageViewModel, 'draw' | 'statLine'> {
    const spinning = state.roulette.spinning && state.roulette.kind === 'rally';
    const rally = this.rallies.find(spinning ? state.roulette.hitId : state.pickedRallyId) ?? null;
    if (rally === null) {
      return {
        rally: null,
        spinning: false,
        revealed: false,
        kicker: APP_LABELS.stageIdle,
        name: APP_LABELS.stageEmptyName,
        route: '',
        meta: null,
        hint: APP_LABELS.rallyStageHint,
        announcement: '',
        stops: [],
      };
    }
    const count = countOf(state.rally, rally.id);
    return {
      rally: this.visual(rally),
      spinning,
      revealed: !spinning && state.revealCount > 0,
      kicker: spinning ? APP_LABELS.stageSpinning : APP_LABELS.rallyStageResult,
      name: rally.name,
      route: routeLine(this.courseNames(rally)),
      meta: spinning
        ? null
        : { badge: APP_LABELS.rallyBadge, count: drawnTimesLabel(count), isNew: this.isFirstDrawOfNew(rally, count) },
      hint: '',
      announcement: spinning ? '' : `${APP_LABELS.rallyResultLabel} : ${rally.name}`,
      stops: this.stops(rally),
    };
  }

  private rallyGrid(state: AppState, stats: DrawStats): RallyGridViewModel {
    const { mode } = state.settings;
    const used = new Set(state.rally.used);
    const hitId = state.roulette.kind === 'rally' ? state.roulette.hitId : null;
    const spinning = state.roulette.spinning;
    const tiles = this.rallies.rallies.map((rally): RallyTileViewModel => {
      const count = countOf(state.rally, rally.id);
      const hit = hitId === rally.id;
      return {
        rally: this.visual(rally),
        ends: this.endsLine(rally),
        version: rallyVersionLabel(rally.addedIn),
        count: count > 0 ? `×${count}` : null,
        hit,
        picked: !hit && !spinning && state.pickedRallyId === rally.id,
        done: mode === 'unique' && used.has(rally.id),
        out: mode === 'least' && count > stats.minCount,
        isNew: isNew(rally, state.rally.counts, this.rallies.latestUpdate),
      };
    });
    const newCount = tiles.filter((tile) => tile.isNew).length;
    return {
      statLine: rallyStatLine(mode, stats),
      newLine: newCount > 0 ? newRalliesLine(newCount) : null,
      tiles,
    };
  }

  private rallyHistory(state: AppState): RallyHistoryItemViewModel[] {
    return state.rally.history.flatMap((entry) => {
      const rally = this.rallies.find(entry.id);
      return rally ? [{ rally: this.visual(rally), route: routeLine(this.courseNames(rally)), num: `#${entry.num}` }] : [];
    });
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
      const hit = state.roulette.kind === 'course' && state.roulette.hitId === course.id;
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
      return course ? [{ course, num: `#${entry.num}` }] : [];
    });
  }
}
