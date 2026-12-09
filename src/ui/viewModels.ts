import type { AppState, View } from '../application/AppState';
import type { Catalog } from '../domain/Catalog';
import type { Course } from '../domain/Course';
import { selectPool, TOGGLEABLE_CATEGORIES, type DrawMode, type ToggleableCategory } from '../domain/DrawSettings';
import { countOf } from '../domain/DrawState';
import { computeStats } from '../domain/DrawStats';
import {
  APP_LABELS,
  CATEGORY_LABELS,
  MODE_LABELS,
  categoryBadge,
  drawnTimesLabel,
  importConfirmText,
  noticeText,
  statLine,
  summaryLine,
  totalLine,
  plural,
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
  readonly meta: { readonly cup: string; readonly count: string; readonly category: string | null } | null;
  /** Texte annoncé aux lecteurs d'écran une fois le tirage validé. */
  readonly announcement: string;
}

export interface TileViewModel {
  readonly course: Course;
  readonly count: string | null;
  readonly hit: boolean;
  readonly picked: boolean;
  readonly done: boolean;
  readonly out: boolean;
}

export interface GridViewModel {
  readonly poolLine: string;
  readonly tiles: readonly TileViewModel[];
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
}

export interface AppViewModel {
  readonly view: View;
  readonly busy: boolean;
  readonly notice: string | null;
  readonly header: HeaderViewModel;
  readonly stage: StageViewModel;
  readonly grid: GridViewModel;
  readonly history: readonly HistoryItemViewModel[];
  readonly settings: SettingsViewModel;
  /** Texte de la confirmation d'import ; `null` quand aucune confirmation n'est attendue. */
  readonly confirmText: string | null;
}

/** Transforme l'état de l'application en données prêtes à afficher : les vues n'ont rien à calculer. */
export class ViewModelFactory {
  constructor(private readonly catalog: Catalog) {}

  create(state: AppState): AppViewModel {
    const pool = selectPool(this.catalog.courses, state.settings);
    const stats = computeStats(pool, state.draw);
    const { mode } = state.settings;
    const busy = state.roulette.spinning;

    return {
      view: state.view,
      busy,
      notice: state.notice === null ? null : noticeText(state.notice, state.noticeDetail),
      confirmText: state.pendingImport ? importConfirmText(state.pendingImport.draw.total) : null,
      header: { summary: summaryLine(mode, stats) },
      stage: this.stage(state),
      grid: { poolLine: `${plural(pool.length, 'circuit', 'circuits')} en jeu`, tiles: this.tiles(state, pool, stats.minCount) },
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
      },
    };
  }

  private stage(state: AppState): StageViewModel {
    const spinning = state.roulette.spinning;
    const course = this.catalog.find(spinning ? state.roulette.hitId : state.pickedId) ?? null;
    const showMeta = course !== null && !spinning;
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
            category: categoryBadge(course.category),
          }
        : null,
      announcement: !spinning && course ? `${APP_LABELS.resultLabel} : ${course.name}` : '',
    };
  }

  private tiles(state: AppState, pool: readonly Course[], minCount: number): TileViewModel[] {
    const used = new Set(state.draw.used);
    const { mode } = state.settings;
    return pool.map((course) => {
      const count = countOf(state.draw, course.id);
      const hit = state.roulette.hitId === course.id;
      return {
        course,
        count: count > 0 ? `×${count}` : null,
        hit,
        picked: !hit && !state.roulette.spinning && state.pickedId === course.id,
        done: mode === 'unique' && used.has(course.id),
        out: mode === 'least' && count > minCount,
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
