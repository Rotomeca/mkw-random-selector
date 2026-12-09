import coursesFile from '../../data/courses.json';
import type { Course } from '../domain/Course';
import { parseCourses, parseLatestUpdate } from '../domain/CourseParser';

/** Charge et valide `courses.json` ; les entrées invalides sont signalées en console puis ignorées. */
export function loadCourses(): Course[] {
  return parseCourses(coursesFile, (index, reason) => {
    console.warn(`courses.json : entrée ${index} ignorée — ${reason}`);
  });
}

/** Version du jeu dont `courses.json` est à jour ; sert au badge « Nouveau ». */
export function loadLatestUpdate(): string | null {
  return parseLatestUpdate(coursesFile);
}
