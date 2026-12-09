import type { Challenge } from './Challenge';
import type { InvalidEntryReporter } from './CourseParser';

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function parseChallenge(raw: unknown): Challenge | string {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return 'entrée non objet';
  const { id, label } = raw as Record<string, unknown>;
  if (!isNonEmptyString(id)) return 'id manquant';
  if (!isNonEmptyString(label)) return `libellé manquant (${id})`;
  return { id, label };
}

/**
 * Valide le contenu de `challenges.json`. Une entrée invalide ou un doublon d'`id`
 * est ignoré et signalé, sans jamais interrompre le chargement.
 */
export function parseChallenges(raw: unknown, onInvalid: InvalidEntryReporter): Challenge[] {
  if (!Array.isArray(raw)) {
    onInvalid(-1, 'le fichier doit contenir un tableau');
    return [];
  }

  const seen = new Set<string>();
  const challenges: Challenge[] = [];
  (raw as unknown[]).forEach((entry, index) => {
    const parsed = parseChallenge(entry);
    if (typeof parsed === 'string') {
      onInvalid(index, parsed);
    } else if (seen.has(parsed.id)) {
      onInvalid(index, `id en double (${parsed.id})`);
    } else {
      seen.add(parsed.id);
      challenges.push(parsed);
    }
  });
  return challenges;
}
