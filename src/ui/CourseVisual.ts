import type { Course } from '../domain/Course';
import { h, setClass } from './dom';
import { sceneBackground } from './sceneStyle';

export interface CourseVisualOptions {
  readonly loading: 'lazy' | 'eager';
  /** Ligne centrale en pointillés (grande carte uniquement). */
  readonly centerLine: boolean;
}

/**
 * Visuel d'un circuit : la scène CSS sert de fond, la capture (si elle existe) la recouvre.
 * Une capture absente ou cassée laisse donc simplement la scène visible.
 */
export class CourseVisual {
  readonly element: HTMLElement;
  private readonly capture: HTMLImageElement;
  private currentId: string | null | undefined;

  constructor(options: CourseVisualOptions) {
    this.capture = h('img', { class: 'mk-visual__capture', alt: '', loading: options.loading, decoding: 'async' });
    this.capture.addEventListener('load', () => setClass(this.capture, 'is-loaded', this.capture.naturalWidth > 0));
    this.capture.addEventListener('error', () => setClass(this.capture, 'is-loaded', false));

    const road = h('div', { class: 'mk-visual__road', 'aria-hidden': 'true' });
    const scene = h('div', { class: 'mk-visual__scene', 'aria-hidden': 'true' }, road);
    if (options.centerLine) scene.append(h('div', { class: 'mk-visual__line' }));
    this.element = h('div', { class: 'mk-visual is-empty' }, scene, this.capture);
  }

  /** Affiche `course`, ou la scène neutre si `null`. */
  show(course: Course | null): void {
    const id = course?.id ?? null;
    if (id === this.currentId) return;
    this.currentId = id;
    setClass(this.element, 'is-empty', course === null);

    if (course === null) {
      setClass(this.capture, 'is-loaded', false);
      this.element.style.removeProperty('--mk-scene');
      this.element.style.removeProperty('--mk-road');
      this.capture.removeAttribute('src');
      return;
    }
    this.element.style.setProperty('--mk-scene', sceneBackground(course.scene));
    this.element.style.setProperty('--mk-road', course.scene.road);
    this.capture.src = `${import.meta.env.BASE_URL}${course.image}`;
  }
}
