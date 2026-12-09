export const HISTORY_LIMIT = 30;

export interface HistoryEntry {
  readonly id: string;
  readonly num: number;
  /** Défi tiré avec le circuit, s'il y en a eu un. */
  readonly challengeId?: string;
}

export interface DrawState {
  /** Nombre de tirages par circuit, tous modes confondus. */
  readonly counts: Readonly<Record<string, number>>;
  /** Circuits déjà tirés dans le cycle en cours (mode « sans doublon »). */
  readonly used: readonly string[];
  /** Du plus récent au plus ancien, `HISTORY_LIMIT` entrées au maximum. */
  readonly history: readonly HistoryEntry[];
  readonly total: number;
}

export const EMPTY_DRAW_STATE: DrawState = { counts: {}, used: [], history: [], total: 0 };

export function countOf(state: DrawState, courseId: string): number {
  return state.counts[courseId] ?? 0;
}

/** Enregistre un tirage : compteur, total, historique. `used` est fourni par la stratégie. */
export function recordDraw(
  state: DrawState,
  courseId: string,
  used: readonly string[],
  challengeId?: string,
): DrawState {
  const total = state.total + 1;
  const entry: HistoryEntry = challengeId === undefined ? { id: courseId, num: total } : { id: courseId, num: total, challengeId };
  return {
    counts: { ...state.counts, [courseId]: countOf(state, courseId) + 1 },
    used,
    history: [entry, ...state.history].slice(0, HISTORY_LIMIT),
    total,
  };
}
