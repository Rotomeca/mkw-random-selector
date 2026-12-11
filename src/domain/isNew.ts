import type { Identifiable } from './Identifiable';

/** Un élément daté par la version du jeu qui l'a ajouté (circuit ou rallye). */
export interface Versioned extends Identifiable {
  readonly addedIn?: string | undefined;
}

/** L'élément date de la dernière mise à jour du jeu. */
export function isFromLatestUpdate(item: Versioned, latestUpdate: string | null): boolean {
  return latestUpdate !== null && item.addedIn === latestUpdate;
}

/** « Nouveau » : ajouté par la dernière mise à jour et jamais tiré. */
export function isNew(
  item: Versioned,
  counts: Readonly<Record<string, number>>,
  latestUpdate: string | null,
): boolean {
  return isFromLatestUpdate(item, latestUpdate) && (counts[item.id] ?? 0) === 0;
}
