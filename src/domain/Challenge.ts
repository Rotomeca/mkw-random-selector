/** Contrainte facultative proposée avec un circuit tiré. */
export interface Challenge {
  /** Identifiant stable : enregistré dans l'historique. Ne jamais le renommer. */
  readonly id: string;
  readonly label: string;
}
