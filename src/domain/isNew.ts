import type { Course } from './Course';

/** Le circuit date de la dernière mise à jour du jeu. */
export function isFromLatestUpdate(course: Course, latestUpdate: string | null): boolean {
  return latestUpdate !== null && course.addedIn === latestUpdate;
}

/** « Nouveau » : ajouté par la dernière mise à jour et jamais tiré. */
export function isNew(
  course: Course,
  counts: Readonly<Record<string, number>>,
  latestUpdate: string | null,
): boolean {
  return isFromLatestUpdate(course, latestUpdate) && (counts[course.id] ?? 0) === 0;
}
