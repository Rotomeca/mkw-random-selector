import { h, setClass } from './dom';

/** Ce que le visuel d'un rallye a besoin de connaître : son identité et son bandeau (déjà calculé). */
export interface RallyVisualData {
  readonly id: string;
  readonly name: string;
  /** Fond CSS du bandeau fait maison : les six circuits côte à côte. */
  readonly strip: string;
}

export interface RallyVisualOptions {
  readonly loading: 'lazy' | 'eager';
  /** Afficher l'icône officielle par-dessus le bandeau, quand elle existe. */
  readonly emblem: boolean;
}

/**
 * Visuel d'un rallye : le bandeau fait maison sert de fond, l'icône officielle
 * (`public/rallies/<id>.webp`, non versionnée) la recouvre si elle existe.
 * Une icône absente ou cassée laisse simplement le bandeau visible.
 */
export class RallyVisual {
  readonly element: HTMLElement;
  private readonly emblem: HTMLImageElement | null;
  private currentId: string | null | undefined;

  constructor(options: RallyVisualOptions) {
    const strip = h('div', { class: 'mk-visual__scene', 'aria-hidden': 'true' });
    this.element = h('div', { class: 'mk-visual mk-visual--strip is-empty' }, strip);
    this.emblem = options.emblem
      ? h('img', { class: 'mk-visual__emblem', alt: '', loading: options.loading, decoding: 'async' })
      : null;
    const { emblem } = this;
    if (emblem) {
      emblem.addEventListener('load', () => setClass(emblem, 'is-loaded', emblem.naturalWidth > 0));
      emblem.addEventListener('error', () => setClass(emblem, 'is-loaded', false));
      this.element.append(emblem);
    }
  }

  /** Affiche `rally`, ou le bandeau neutre si `null`. */
  show(rally: RallyVisualData | null): void {
    const id = rally?.id ?? null;
    if (id === this.currentId) return;
    this.currentId = id;
    setClass(this.element, 'is-empty', rally === null);

    if (rally === null) {
      this.element.style.removeProperty('--mk-scene');
      if (this.emblem) {
        setClass(this.emblem, 'is-loaded', false);
        this.emblem.removeAttribute('src');
      }
      return;
    }
    this.element.style.setProperty('--mk-scene', rally.strip);
    if (this.emblem) this.emblem.src = `${import.meta.env.BASE_URL}rallies/${rally.id}.webp`;
  }
}
