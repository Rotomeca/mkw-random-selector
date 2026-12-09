import type { Course } from './Course';
import { pickOne, randomInt, type Random } from './Random';

export interface RouletteStep {
  readonly courseId: string;
  /** Délai depuis le début de la roulette, en millisecondes (cumulé). */
  readonly atMs: number;
  /** Vibration brève à cette étape (seconde moitié de la roulette). */
  readonly vibrates: boolean;
}

export interface RouletteInput {
  readonly candidates: readonly Course[];
  readonly pool: readonly Course[];
  readonly target: Course;
  readonly random: Random;
  /**
   * Instants imposés des étapes (ms depuis le début, croissants), par exemple ceux des clics d'un
   * fichier son : la roulette a alors autant d'étapes que d'instants, la dernière étant la cible.
   */
  readonly timeline?: readonly number[] | undefined;
}

const MIN_STEPS = 16;
const MAX_STEPS = 22;
const BASE_DELAY_MS = 45;
const SLOWDOWN_MS = 320;
const SLOWDOWN_EXPONENT = 2.6;
const VIBRATION_THRESHOLD = 0.55;

function stepDelay(progress: number): number {
  return BASE_DELAY_MS + SLOWDOWN_MS * progress ** SLOWDOWN_EXPONENT;
}

/** Choisit un circuit en évitant `avoided` ; s'il n'y a pas d'autre choix, tolère un doublon. */
function pickAvoiding(random: Random, list: readonly Course[], avoided: readonly string[]): string {
  const allowed = list.filter((course) => !avoided.includes(course.id));
  return pickOne(random, allowed.length > 0 ? allowed : list).id;
}

/** Identifiants affichés : jamais deux fois le même de suite, la dernière étape est la cible. */
function pickCourseIds(input: RouletteInput, count: number): string[] {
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

/** Construit la roulette : 16 à 22 étapes qui ralentissent nettement vers la cible. */
export function buildRoulette(input: RouletteInput): RouletteStep[] {
  const { timeline } = input;
  const fixed = timeline !== undefined && timeline.length >= 2;
  const count = fixed ? timeline.length : randomInt(input.random, MIN_STEPS, MAX_STEPS);
  let elapsed = 0;
  return pickCourseIds(input, count).map((courseId, index) => {
    const progress = index / (count - 1);
    elapsed = fixed ? (timeline[index] ?? elapsed) : elapsed + stepDelay(progress);
    return { courseId, atMs: elapsed, vibrates: progress > VIBRATION_THRESHOLD };
  });
}
