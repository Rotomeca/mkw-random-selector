export type CourseCategory = 'base' | 'remix' | 'retro';

export type SunSide = 'left' | 'right';

/** Visuel de repli d'un circuit, dessiné en CSS quand aucune capture n'est disponible. */
export interface CourseScene {
  readonly sky1: string;
  readonly sky2: string;
  readonly ground: string;
  readonly sun: string;
  /** Couleur ou dégradé CSS de la route. */
  readonly road: string;
  readonly sunSide: SunSide;
}

export interface Course {
  /** Identifiant stable : clé de stockage et nom de fichier de capture. Ne jamais le renommer. */
  readonly id: string;
  readonly name: string;
  readonly cup: string;
  readonly category: CourseCategory;
  /** Version du jeu qui a ajouté le circuit (ex. « 1.9.0 »), si elle est connue. */
  readonly addedIn?: string;
  readonly image: string;
  readonly scene: CourseScene;
}
