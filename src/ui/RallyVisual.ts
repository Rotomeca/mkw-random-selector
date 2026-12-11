import { h, setClass } from './dom';

/** Ce que le visuel d'un rallye a besoin de connaître : son identité, son bandeau de repli et les captures de ses étapes. */
export interface RallyVisualData {
  readonly id: string;
  readonly name: string;
  /** Fond CSS du bandeau fait maison : les six circuits côte à côte (repli sous les captures). */
  readonly strip: string;
  /** Chemin (relatif à la base) de la capture de chaque étape, dans l'ordre. */
  readonly images: readonly string[];
}

export interface RallyVisualOptions {
  readonly loading: 'lazy' | 'eager';
  /** Afficher l'icône officielle par-dessus le bandeau, quand elle existe. */
  readonly emblem: boolean;
}

/** Une case du bandeau : la capture recouvre le fond de couleur quand elle est chargée. */
function createShot(loading: 'lazy' | 'eager'): HTMLImageElement {
  const shot = h('img', { class: 'mk-visual__shot', alt: '', loading, decoding: 'async' });
  shot.addEventListener('load', () => setClass(shot, 'is-loaded', shot.naturalWidth > 0));
  shot.addEventListener('error', () => setClass(shot, 'is-loaded', false));
  return shot;
}

/**
 * Visuel d'un rallye : le bandeau de couleurs fait maison sert de fond, les captures des six circuits
 * le recouvrent case par case, et l'icône officielle (`public/rallies/<id>.webp`, non versionnée)
 * se pose par-dessus. Une image absente ou cassée laisse simplement visible ce qui est dessous.
 */
export class RallyVisual {
  readonly element: HTMLElement;
  private readonly shots: HTMLImageElement[] = [];
  private readonly shotsBox = h('div', { class: 'mk-visual__shots', 'aria-hidden': 'true' });
  private readonly emblem: HTMLImageElement | null;
  private currentId: string | null | undefined;

  constructor(private readonly options: RallyVisualOptions) {
    const strip = h('div', { class: 'mk-visual__scene', 'aria-hidden': 'true' });
    this.element = h('div', { class: 'mk-visual mk-visual--strip is-empty' }, strip, this.shotsBox);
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
      this.shots.forEach((shot) => {
        setClass(shot, 'is-loaded', false);
        shot.removeAttribute('src');
      });
      if (this.emblem) {
        setClass(this.emblem, 'is-loaded', false);
        this.emblem.removeAttribute('src');
      }
      return;
    }
    this.element.style.setProperty('--mk-scene', rally.strip);
    this.showShots(rally.images);
    // L'ancienne icône reste visible jusqu'au chargement de la nouvelle : pas de clignotement pendant la roulette.
    if (this.emblem) this.emblem.src = `${import.meta.env.BASE_URL}rallies/${rally.id}.webp`;
  }

  private showShots(images: readonly string[]): void {
    while (this.shots.length < images.length) {
      const shot = createShot(this.options.loading);
      this.shots.push(shot);
      this.shotsBox.append(shot);
    }
    this.shotsBox.style.setProperty('--mk-shots', String(images.length));
    this.shots.forEach((shot, index) => {
      const image = images[index];
      if (image === undefined) {
        setClass(shot, 'is-loaded', false);
        shot.removeAttribute('src');
        return;
      }
      const src = `${import.meta.env.BASE_URL}${image}`;
      if (shot.getAttribute('src') !== src) shot.src = src;
    });
  }
}
