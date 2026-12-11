/** Un rallye du mode Survie : six circuits enchaînés, du départ à l'arrivée. */
export interface Rally {
  /** Identifiant stable : clé de stockage et nom de fichier de l'icône. Ne jamais le renommer. */
  readonly id: string;
  readonly name: string;
  /** Version du jeu qui a ajouté le rallye (ex. « 1.9.0 »). */
  readonly addedIn: string;
  /** Les `id` des 6 circuits (`courses.json`), dans l'ordre. */
  readonly stops: readonly string[];
}

export const RALLY_STOP_COUNT = 6;
