/** Générateur aléatoire injectable : renvoie un nombre dans [0, 1[. */
export type Random = () => number;

/** Entier dans [min, max] (bornes incluses). */
export function randomInt(random: Random, min: number, max: number): number {
  return min + Math.floor(random() * (max - min + 1));
}

/** Choix uniforme dans une liste non vide ; l'indice est borné pour tolérer un aléa égal à 1. */
export function pickOne<T>(random: Random, items: readonly T[]): T {
  const item = items[Math.min(items.length - 1, Math.floor(random() * items.length))];
  if (item === undefined) throw new Error('Impossible de choisir dans une liste vide.');
  return item;
}
