import coursesFile from '../../data/courses.json';
import type { Course } from '../domain/Course';
import { parseCourses } from '../domain/CourseParser';

/** Charge et valide `courses.json` ; les entrées invalides sont signalées en console puis ignorées. */
export function loadCourses(): Course[] {
  return parseCourses(coursesFile, (index, reason) => {
    console.warn(`courses.json : entrée ${index} ignorée — ${reason}`);
  });
}
