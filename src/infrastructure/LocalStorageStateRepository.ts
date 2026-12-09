import { DEFAULT_SNAPSHOT, type Snapshot } from '../application/AppState';
import type { StateRepository } from '../application/ports';
import { DEFAULT_SETTINGS, isDrawMode } from '../domain/DrawSettings';
import { HISTORY_LIMIT, type HistoryEntry } from '../domain/DrawState';

export const STORAGE_KEY = 'mkw-tirage-v1';
const STORAGE_VERSION = 1;

interface PersistedState {
  version: typeof STORAGE_VERSION;
  mode: string;
  retro: boolean;
  remix: boolean;
  counts: Record<string, number>;
  used: string[];
  history: HistoryEntry[];
  total: number;
}

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function readBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function readCounts(value: unknown): Record<string, number> {
  if (!isRecord(value)) return {};
  const counts: Record<string, number> = {};
  for (const [id, count] of Object.entries(value)) {
    if (isCount(count)) counts[id] = count;
  }
  return counts;
}

function readUsed(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((id): id is string => typeof id === 'string') : [];
}

function readHistory(value: unknown): HistoryEntry[] {
  if (!Array.isArray(value)) return [];
  const entries: HistoryEntry[] = [];
  for (const item of value as unknown[]) {
    if (isRecord(item) && typeof item['id'] === 'string' && isCount(item['num'])) {
      entries.push({ id: item['id'], num: item['num'] });
    }
  }
  return entries.slice(0, HISTORY_LIMIT);
}

/**
 * Lit un état sérialisé. Les `id` inconnus sont conservés tels quels : c'est à l'affichage
 * de les ignorer, pour ne pas perdre de données si un circuit disparaît puis revient du fichier.
 */
function toSnapshot(raw: unknown): Snapshot {
  if (!isRecord(raw) || raw['version'] !== STORAGE_VERSION) return DEFAULT_SNAPSHOT;
  return {
    settings: {
      mode: isDrawMode(raw['mode']) ? raw['mode'] : DEFAULT_SETTINGS.mode,
      retro: readBoolean(raw['retro'], DEFAULT_SETTINGS.retro),
      remix: readBoolean(raw['remix'], DEFAULT_SETTINGS.remix),
    },
    draw: {
      counts: readCounts(raw['counts']),
      used: readUsed(raw['used']),
      history: readHistory(raw['history']),
      total: isCount(raw['total']) ? raw['total'] : 0,
    },
  };
}

function toPersisted({ settings, draw }: Snapshot): PersistedState {
  return {
    version: STORAGE_VERSION,
    mode: settings.mode,
    retro: settings.retro,
    remix: settings.remix,
    counts: { ...draw.counts },
    used: [...draw.used],
    history: draw.history.map((entry) => ({ ...entry })),
    total: draw.total,
  };
}

/** Persistance dans `localStorage`, versionnée ; toute erreur (stockage absent, JSON corrompu) est absorbée. */
export class LocalStorageStateRepository implements StateRepository {
  constructor(private readonly storage: () => Storage = () => window.localStorage) {}

  load(): Snapshot {
    try {
      const raw = this.storage().getItem(STORAGE_KEY);
      return raw === null ? DEFAULT_SNAPSHOT : toSnapshot(JSON.parse(raw));
    } catch {
      return DEFAULT_SNAPSHOT;
    }
  }

  save(snapshot: Snapshot): void {
    try {
      this.storage().setItem(STORAGE_KEY, JSON.stringify(toPersisted(snapshot)));
    } catch {
      // Stockage indisponible ou plein : l'application continue sans persistance.
    }
  }
}
