import type { Course, CourseCategory, CourseScene, SunSide } from './Course';

export type InvalidEntryReporter = (index: number, reason: string) => void;

const CATEGORIES: readonly CourseCategory[] = ['base', 'remix', 'retro'];
const SUN_SIDES: readonly SunSide[] = ['left', 'right'];

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isOneOf<T extends string>(allowed: readonly T[], value: unknown): value is T {
  return allowed.some((item) => item === value);
}

function parseScene(raw: unknown): CourseScene | null {
  if (!isRecord(raw)) return null;
  const { sky1, sky2, ground, sun, road, sunSide } = raw;
  if (
    !isNonEmptyString(sky1) ||
    !isNonEmptyString(sky2) ||
    !isNonEmptyString(ground) ||
    !isNonEmptyString(sun) ||
    !isNonEmptyString(road) ||
    !isOneOf(SUN_SIDES, sunSide)
  ) {
    return null;
  }
  return { sky1, sky2, ground, sun, road, sunSide };
}

function parseCourse(raw: unknown): Course | string {
  if (!isRecord(raw)) return 'entrée non objet';
  const { id, name, cup, category, image } = raw;
  if (!isNonEmptyString(id)) return 'id manquant';
  if (!isNonEmptyString(name)) return `nom manquant (${id})`;
  if (!isNonEmptyString(cup)) return `coupe manquante (${id})`;
  if (!isOneOf(CATEGORIES, category)) return `catégorie inconnue (${id})`;
  if (!isNonEmptyString(image)) return `image manquante (${id})`;
  const scene = parseScene(raw['scene']);
  if (!scene) return `scène invalide (${id})`;
  const addedIn = raw['addedIn'];
  if (addedIn !== undefined && !isNonEmptyString(addedIn)) return `addedIn invalide (${id})`;
  return addedIn === undefined ? { id, name, cup, category, image, scene } : { id, name, cup, category, addedIn, image, scene };
}

/**
 * Valide le contenu de `courses.json`. Une entrée invalide ou un doublon d'`id`
 * est ignoré et signalé, sans jamais interrompre le chargement.
 */
export function parseCourses(raw: unknown, onInvalid: InvalidEntryReporter): Course[] {
  const entries = isRecord(raw) ? raw['courses'] : undefined;
  if (!Array.isArray(entries)) {
    onInvalid(-1, 'la propriété « courses » doit être un tableau');
    return [];
  }

  const seen = new Set<string>();
  const courses: Course[] = [];
  entries.forEach((entry: unknown, index) => {
    const parsed = parseCourse(entry);
    if (typeof parsed === 'string') {
      onInvalid(index, parsed);
    } else if (seen.has(parsed.id)) {
      onInvalid(index, `id en double (${parsed.id})`);
    } else {
      seen.add(parsed.id);
      courses.push(parsed);
    }
  });
  return courses;
}

/** Version du jeu la plus récente couverte par `courses.json` (`latestUpdate`), ou `null` si absente. */
export function parseLatestUpdate(raw: unknown): string | null {
  const value = isRecord(raw) ? raw['latestUpdate'] : undefined;
  return isNonEmptyString(value) ? value : null;
}
