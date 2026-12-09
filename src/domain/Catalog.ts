import type { Course } from './Course';

/** L'ensemble des circuits connus, avec accès par identifiant. */
export class Catalog {
  private readonly index: ReadonlyMap<string, Course>;

  constructor(
    readonly courses: readonly Course[],
    /** Version du jeu la plus récente : les circuits qu'elle a ajoutés sont « nouveaux » tant qu'ils n'ont pas été tirés. */
    readonly latestUpdate: string | null = null,
  ) {
    this.index = new Map(courses.map((course) => [course.id, course]));
  }

  find(id: string | null): Course | undefined {
    return id === null ? undefined : this.index.get(id);
  }

  countIn(category: Course['category']): number {
    return this.courses.filter((course) => course.category === category).length;
  }
}
