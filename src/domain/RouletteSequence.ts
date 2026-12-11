import type { Identifiable } from './Identifiable';
import { pickOne, randomInt, type Random } from './Random';

export interface RouletteStep {
  /** Élément (circuit ou rallye) mis en surbrillance à cette étape. */
  readonly itemId: string;
  /** Délai depuis le début de la roulette, en millisecondes (cumulé). */
  readonly atMs: number;
  /** Vibration brève à cette étape (seconde moitié de la roulette). */
  readonly vibrates: boolean;
}

/** Rythme d'une roulette : nombre d'étapes et délais `baseDelayMs + slowdownMs × p^2,6`. */
export interface RouletteProfile {
  readonly minSteps: number;
  readonly maxSteps: number;
  readonly baseDelayMs: number;
  readonly slowdownMs: number;
}

export const COURSE_ROULETTE: RouletteProfile = { minSteps: 16, maxSteps: 22, baseDelayMs: 45, slowdownMs: 320 };
export const RALLY_ROULETTE: RouletteProfile = { minSteps: 14, maxSteps: 19, baseDelayMs: 55, slowdownMs: 340 };

export interface RouletteInput<T extends Identifiable = Identifiable> {
  readonly candidates: readonly T[];
  readonly pool: readonly T[];
  readonly target: T;
  readonly random: Random;
  /** Rythme ; les circuits par défaut. */
  readonly profile?: RouletteProfile | undefined;
  /**
   * Instants imposés des étapes (ms depuis le début, croissants), par exemple ceux des clics d'un
   * fichier son : la roulette a alors autant d'étapes que d'instants, la dernière étant la cible.
   */
  readonly timeline?: readonly number[] | undefined;
}

const SLOWDOWN_EXPONENT = 2.6;
const VIBRATION_THRESHOLD = 0.55;

function stepDelay(profile: RouletteProfile, progress: number): number {
  return profile.baseDelayMs + profile.slowdownMs * progress ** SLOWDOWN_EXPONENT;
}

/** Choisit un élément en évitant `avoided` ; s'il n'y a pas d'autre choix, tolère un doublon. */
function pickAvoiding<T extends Identifiable>(random: Random, list: readonly T[], avoided: readonly string[]): string {
  const allowed = list.filter((item) => !avoided.includes(item.id));
  return pickOne(random, allowed.length > 0 ? allowed : list).id;
}

/** Identifiants affichés : jamais deux fois le même de suite, la dernière étape est la cible. */
function pickItemIds<T extends Identifiable>(input: RouletteInput<T>, count: number): string[] {
  const { candidates, pool, target, random } = input;
  const spinList = candidates.length > 1 ? candidates : pool;
  const ids: string[] = [];
  for (let index = 0; index < count - 1; index++) {
    const isLastFiller = index === count - 2;
    const avoided = [ids[index - 1], isLastFiller ? target.id : undefined];
    ids.push(pickAvoiding(random, spinList, avoided.filter((id): id is string => id !== undefined)));
  }
  ids.push(target.id);
  return ids;
}

/** Construit la roulette : des étapes qui ralentissent nettement vers la cible. */
export function buildRoulette<T extends Identifiable>(input: RouletteInput<T>): RouletteStep[] {
  const { timeline } = input;
  const profile = input.profile ?? COURSE_ROULETTE;
  const fixed = timeline !== undefined && timeline.length >= 2;
  const count = fixed ? timeline.length : randomInt(input.random, profile.minSteps, profile.maxSteps);
  let elapsed = 0;
  return pickItemIds(input, count).map((itemId, index) => {
    const progress = index / (count - 1);
    elapsed = fixed ? (timeline[index] ?? elapsed) : elapsed + stepDelay(profile, progress);
    return { itemId, atMs: elapsed, vibrates: progress > VIBRATION_THRESHOLD };
  });
}
