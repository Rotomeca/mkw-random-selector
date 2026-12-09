import type { Course } from './Course';

export type DrawMode = 'pure' | 'unique' | 'least';

export const DRAW_MODES: readonly DrawMode[] = ['pure', 'unique', 'least'];

export interface DrawSettings {
  readonly mode: DrawMode;
  /** Inclure les tracés alternatifs. */
  readonly remix: boolean;
  /** Inclure les circuits rétro SNES. */
  readonly retro: boolean;
  /** Circuits écartés à la main du tirage ; conservés même si leur catégorie est désactivée. */
  readonly excluded: readonly string[];
  /** Ajouter un défi aléatoire à chaque tirage. */
  readonly challenges: boolean;
  /** Sons de la roulette. */
  readonly sound: boolean;
  /** Annonce du circuit en plein écran après chaque tirage. */
  readonly announce: boolean;
  /** Secouer l'appareil lance un tirage. */
  readonly shake: boolean;
  /** Garder l'écran allumé. */
  readonly wakeLock: boolean;
}

/** Catégories activables par un interrupteur ; `base` est toujours active. */
export type ToggleableCategory = 'remix' | 'retro';

export const TOGGLEABLE_CATEGORIES: readonly ToggleableCategory[] = ['remix', 'retro'];

export const DEFAULT_SETTINGS: DrawSettings = { mode: 'pure', remix: true, retro: true, excluded: [], challenges: false, sound: true, announce: true, shake: false, wakeLock: false };

export function isDrawMode(value: unknown): value is DrawMode {
  return DRAW_MODES.some((mode) => mode === value);
}

/** Les circuits que les interrupteurs de catégorie laissent affichés (exclusions manuelles comprises). */
export function selectCategoryPool(courses: readonly Course[], settings: DrawSettings): Course[] {
  return courses.filter((course) => course.category === 'base' || settings[course.category]);
}

/** Le pool : les circuits en jeu, après les interrupteurs de catégorie puis les exclusions manuelles. */
export function selectPool(courses: readonly Course[], settings: DrawSettings): Course[] {
  const excluded = new Set(settings.excluded);
  return selectCategoryPool(courses, settings).filter((course) => !excluded.has(course.id));
}

/**
 * Bascule l'exclusion d'un circuit. Renvoie `null` si le circuit est inconnu ou si l'exclusion
 * viderait le pool : au moins un circuit doit rester en jeu.
 */
export function toggleExcluded(
  settings: DrawSettings,
  courses: readonly Course[],
  courseId: string,
): DrawSettings | null {
  if (!courses.some((course) => course.id === courseId)) return null;
  if (settings.excluded.includes(courseId)) {
    return { ...settings, excluded: settings.excluded.filter((id) => id !== courseId) };
  }
  const next = { ...settings, excluded: [...settings.excluded, courseId] };
  return selectPool(courses, next).length > 0 ? next : null;
}
