import type { InvalidEntryReporter } from './CourseParser';
import { RALLY_STOP_COUNT, type Rally } from './Rally';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function parseRally(raw: unknown, courseIds: ReadonlySet<string>): Rally | string {
  if (!isRecord(raw)) return 'entrée non objet';
  const { id, name, addedIn, stops } = raw;
  if (!isNonEmptyString(id)) return 'id manquant';
  if (!isNonEmptyString(name)) return `nom manquant (${id})`;
  if (!isNonEmptyString(addedIn)) return `addedIn manquant (${id})`;
  if (!Array.isArray(stops) || stops.length !== RALLY_STOP_COUNT) return `il faut exactement ${RALLY_STOP_COUNT} étapes (${id})`;
  const ids: string[] = [];
  for (const stop of stops as unknown[]) {
    if (typeof stop !== 'string' || !courseIds.has(stop)) return `circuit inconnu « ${String(stop)} » (${id})`;
    ids.push(stop);
  }
  return { id, name, addedIn, stops: ids };
}

/**
 * Valide le contenu de `rallies.json`. Une entrée invalide (étapes mal comptées, circuit inconnu,
 * doublon d'`id`) est ignorée et signalée, sans jamais interrompre le chargement.
 */
export function parseRallies(raw: unknown, courseIds: Iterable<string>, onInvalid: InvalidEntryReporter): Rally[] {
  const entries = isRecord(raw) ? raw['rallies'] : undefined;
  if (!Array.isArray(entries)) {
    onInvalid(-1, 'la propriété « rallies » doit être un tableau');
    return [];
  }

  const known = new Set(courseIds);
  const seen = new Set<string>();
  const rallies: Rally[] = [];
  (entries as unknown[]).forEach((entry, index) => {
    const parsed = parseRally(entry, known);
    if (typeof parsed === 'string') {
      onInvalid(index, parsed);
    } else if (seen.has(parsed.id)) {
      onInvalid(index, `id en double (${parsed.id})`);
    } else {
      seen.add(parsed.id);
      rallies.push(parsed);
    }
  });
  return rallies;
}
