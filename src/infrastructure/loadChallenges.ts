import challengesFile from '../../data/challenges.json';
import type { Challenge } from '../domain/Challenge';
import { parseChallenges } from '../domain/ChallengeParser';

/** Charge et valide `challenges.json` ; les entrées invalides sont signalées en console puis ignorées. */
export function loadChallenges(): Challenge[] {
  return parseChallenges(challengesFile, (index, reason) => {
    console.warn(`challenges.json : entrée ${index} ignorée — ${reason}`);
  });
}
