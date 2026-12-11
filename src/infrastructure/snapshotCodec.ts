import { DEFAULT_SNAPSHOT, type Snapshot } from '../application/AppState';
import { DEFAULT_SETTINGS, isDrawMode } from '../domain/DrawSettings';
import { HISTORY_LIMIT, type HistoryEntry } from '../domain/DrawState';
import { RALLY_HISTORY_LIMIT } from '../domain/RallyDrawState';

export const STORAGE_VERSION = 1;
export const EXPORT_APP_ID = 'mkw-tirage';

/** Forme sérialisée de l'état : celle du stockage local et du champ `data` d'un fichier exporté. */
export interface PersistedState {
  version: typeof STORAGE_VERSION;
  mode: string;
  retro: boolean;
  remix: boolean;
  excluded?: string[];
  sound?: boolean;
  announce?: boolean;
  shake?: boolean;
  wakeLock?: boolean;
  counts: Record<string, number>;
  used: string[];
  history: HistoryEntry[];
  total: number;
  // Mode Survie (v3) : champs additifs et optionnels, absents des anciens états.
  rallyCounts?: Record<string, number>;
  rallyUsed?: string[];
  rallyHistory?: HistoryEntry[];
  rallyTotal?: number;
}

interface ExportEnvelope {
  app: typeof EXPORT_APP_ID;
  exportedAt: string;
  data: PersistedState;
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

function readHistory(value: unknown, limit: number = HISTORY_LIMIT): HistoryEntry[] {
  if (!Array.isArray(value)) return [];
  const entries: HistoryEntry[] = [];
  for (const item of value as unknown[]) {
    if (isRecord(item) && typeof item['id'] === 'string' && isCount(item['num'])) {
      // `challengeId` (défis retirés en v3) est ignoré : un ancien état se relit sans erreur.
      entries.push({ id: item['id'], num: item['num'] });
    }
  }
  return entries.slice(0, limit);
}

/**
 * Lit un état sérialisé ; `null` si la version est inconnue. Les `id` inconnus sont conservés
 * tels quels : c'est à l'affichage de les ignorer, pour ne pas perdre de données si un circuit
 * disparaît puis revient du fichier. Les champs absents prennent leur valeur par défaut.
 */
export function persistedToSnapshot(raw: unknown): Snapshot | null {
  if (!isRecord(raw) || raw['version'] !== STORAGE_VERSION) return null;
  return {
    settings: {
      mode: isDrawMode(raw['mode']) ? raw['mode'] : DEFAULT_SETTINGS.mode,
      retro: readBoolean(raw['retro'], DEFAULT_SETTINGS.retro),
      remix: readBoolean(raw['remix'], DEFAULT_SETTINGS.remix),
      excluded: readUsed(raw['excluded']),
      sound: readBoolean(raw['sound'], DEFAULT_SETTINGS.sound),
      announce: readBoolean(raw['announce'], DEFAULT_SETTINGS.announce),
      shake: readBoolean(raw['shake'], DEFAULT_SETTINGS.shake),
      wakeLock: readBoolean(raw['wakeLock'], DEFAULT_SETTINGS.wakeLock),
    },
    draw: {
      counts: readCounts(raw['counts']),
      used: readUsed(raw['used']),
      history: readHistory(raw['history']),
      total: isCount(raw['total']) ? raw['total'] : 0,
    },
    rally: {
      counts: readCounts(raw['rallyCounts']),
      used: readUsed(raw['rallyUsed']),
      history: readHistory(raw['rallyHistory'], RALLY_HISTORY_LIMIT),
      total: isCount(raw['rallyTotal']) ? raw['rallyTotal'] : 0,
    },
  };
}

export function snapshotToPersisted({ settings, draw, rally }: Snapshot): PersistedState {
  return {
    version: STORAGE_VERSION,
    mode: settings.mode,
    retro: settings.retro,
    remix: settings.remix,
    excluded: [...settings.excluded],
    sound: settings.sound,
    announce: settings.announce,
    shake: settings.shake,
    wakeLock: settings.wakeLock,
    counts: { ...draw.counts },
    used: [...draw.used],
    history: draw.history.map((entry) => ({ ...entry })),
    total: draw.total,
    rallyCounts: { ...rally.counts },
    rallyUsed: [...rally.used],
    rallyHistory: rally.history.map((entry) => ({ ...entry })),
    rallyTotal: rally.total,
  };
}

/** Contenu d'un fichier d'export : l'état enveloppé avec l'identifiant de l'application. */
export function encodeSnapshot(snapshot: Snapshot, exportedAt: Date): string {
  const envelope: ExportEnvelope = {
    app: EXPORT_APP_ID,
    exportedAt: exportedAt.toISOString(),
    data: snapshotToPersisted(snapshot),
  };
  return JSON.stringify(envelope, null, 2);
}

/** Relit un fichier d'export ; `null` s'il n'est pas du JSON, n'est pas de cette application ou est illisible. */
export function decodeSnapshot(json: string): Snapshot | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(json);
  } catch {
    return null;
  }
  if (!isRecord(parsed) || parsed['app'] !== EXPORT_APP_ID) return null;
  return persistedToSnapshot(parsed['data']);
}

export function snapshotOrDefault(raw: unknown): Snapshot {
  return persistedToSnapshot(raw) ?? DEFAULT_SNAPSHOT;
}
