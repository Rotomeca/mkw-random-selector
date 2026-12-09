import type { Course } from './Course';

export type DrawMode = 'pure' | 'unique' | 'least';

export const DRAW_MODES: readonly DrawMode[] = ['pure', 'unique', 'least'];

export interface DrawSettings {
  readonly mode: DrawMode;
  /** Inclure les tracés alternatifs. */
  readonly remix: boolean;
  /** Inclure les circuits rétro SNES. */
  readonly retro: boolean;
}

/** Catégories activables par un interrupteur ; `base` est toujours active. */
export type ToggleableCategory = 'remix' | 'retro';

export const TOGGLEABLE_CATEGORIES: readonly ToggleableCategory[] = ['remix', 'retro'];

export const DEFAULT_SETTINGS: DrawSettings = { mode: 'pure', remix: true, retro: true };

export function isDrawMode(value: unknown): value is DrawMode {
  return DRAW_MODES.some((mode) => mode === value);
}

/** Le pool : les circuits retenus par les interrupteurs de catégorie. */
export function selectPool(courses: readonly Course[], settings: DrawSettings): Course[] {
  return courses.filter((course) => course.category === 'base' || settings[course.category]);
}
