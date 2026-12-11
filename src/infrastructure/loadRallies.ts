import ralliesFile from '../../data/rallies.json';
import type { Course } from '../domain/Course';
import { parseLatestUpdate } from '../domain/CourseParser';
import type { Rally } from '../domain/Rally';
import { parseRallies } from '../domain/RallyParser';

/** Charge et valide `rallies.json` ; les entrées invalides sont signalées en console puis ignorées. */
export function loadRallies(courses: readonly Course[]): Rally[] {
  return parseRallies(
    ralliesFile,
    courses.map((course) => course.id),
    (index, reason) => {
      console.warn(`rallies.json : entrée ${index} ignorée — ${reason}`);
    },
  );
}

/** Version du jeu dont `rallies.json` est à jour ; sert au badge « Nouveau » des rallyes. */
export function loadRalliesLatestUpdate(): string | null {
  return parseLatestUpdate(ralliesFile);
}
