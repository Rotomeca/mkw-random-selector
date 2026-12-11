export const HISTORY_LIMIT = 30;

export interface HistoryEntry {
  readonly id: string;
  readonly num: number;
}

/** Ce que les stratégies de tirage lisent : compteurs par identifiant et cycle en cours. */
export interface CycleState {
  readonly counts: Readonly<Record<string, number>>;
  readonly used: readonly string[];
}

export interface DrawState extends CycleState {
  /** Nombre de tirages par circuit, tous modes confondus. */
  readonly counts: Readonly<Record<string, number>>;
  /** Circuits déjà tirés dans le cycle en cours (mode « sans doublon »). */
  readonly used: readonly string[];
  /** Du plus récent au plus ancien, `HISTORY_LIMIT` entrées au maximum. */
  readonly history: readonly HistoryEntry[];
  readonly total: number;
}

export const EMPTY_DRAW_STATE: DrawState = { counts: {}, used: [], history: [], total: 0 };

export function countOf(state: CycleState, id: string): number {
  return state.counts[id] ?? 0;
}

/** Enregistre un tirage : compteur, total, historique. `used` est fourni par la stratégie. */
export function recordDraw(state: DrawState, courseId: string, used: readonly string[]): DrawState {
  const total = state.total + 1;
  return {
    counts: { ...state.counts, [courseId]: countOf(state, courseId) + 1 },
    used,
    history: [{ id: courseId, num: total }, ...state.history].slice(0, HISTORY_LIMIT),
    total,
  };
}
