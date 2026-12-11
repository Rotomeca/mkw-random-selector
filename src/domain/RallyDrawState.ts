import { countOf, type CycleState, type HistoryEntry } from './DrawState';

export const RALLY_HISTORY_LIMIT = 20;

/** Compteurs, cycle et historique des rallyes : séparés de ceux des circuits. */
export interface RallyDrawState extends CycleState {
  readonly history: readonly HistoryEntry[];
  readonly total: number;
}

export const EMPTY_RALLY_DRAW_STATE: RallyDrawState = { counts: {}, used: [], history: [], total: 0 };

/** Enregistre le tirage d'un rallye : compteur, total, historique (20 entrées au maximum). */
export function recordRallyDraw(state: RallyDrawState, rallyId: string, used: readonly string[]): RallyDrawState {
  const total = state.total + 1;
  return {
    counts: { ...state.counts, [rallyId]: countOf(state, rallyId) + 1 },
    used,
    history: [{ id: rallyId, num: total }, ...state.history].slice(0, RALLY_HISTORY_LIMIT),
    total,
  };
}
