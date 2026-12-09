import type { AppActions } from '../application/AppActions';
import { CourseTile } from './CourseTile';
import { h, setFlag, setText } from './dom';
import { APP_LABELS } from './Labels';
import type { View } from './View';
import type { GridViewModel } from './viewModels';

/** Grille des circuits du pool : les vignettes sont créées une fois puis réutilisées, sans clignotement. */
export class CourseGrid implements View<GridViewModel> {
  readonly element: HTMLElement;
  private readonly poolLine = h('p', { class: 'caption mk-grid__pool' });
  private readonly list = h('ul', { class: 'mk-grid__list' });
  private readonly tiles = new Map<string, CourseTile>();
  private readonly banner: HTMLElement;
  private readonly newLine = h('rds-badge', { tone: 'success', size: 'sm', dot: true });
  private readonly tip = h('p', { class: 'caption mk-grid__tip' }, APP_LABELS.longPressTip);

  constructor(private readonly actions: AppActions) {
    const finish = h('rds-secondary-button', { size: 'sm', 'icon-before': 'check', class: 'mk-grid__finish' }, APP_LABELS.finishSelection);
    finish.addEventListener('click', () => actions.setSelecting(false));
    this.banner = h(
      'div',
      { class: 'mk-grid__banner' },
      h('rds-icon', { name: 'eye-off' }),
      h('p', { class: 'helper' }, APP_LABELS.selectBanner),
      finish,
    );
    this.element = h(
      'section',
      { class: 'mk-grid', 'aria-label': APP_LABELS.gridLabel },
      this.banner,
      h('div', { class: 'mk-grid__head' }, h('h2', { class: 'mk-section-title' }, APP_LABELS.gridTitle), this.poolLine, this.newLine),
      this.list,
      this.tip,
    );
  }

  render({ poolLine, tiles, selecting, showTip, newLine }: GridViewModel): void {
    setText(this.poolLine, poolLine);
    setText(this.newLine, newLine ?? '');
    setFlag(this.newLine, 'hidden', newLine === null);
    setFlag(this.banner, 'hidden', !selecting);
    setFlag(this.tip, 'hidden', !showTip);

    const visibleIds = new Set(tiles.map((tile) => tile.course.id));
    for (const [id, tile] of this.tiles) {
      if (!visibleIds.has(id)) {
        tile.element.remove();
        this.tiles.delete(id);
      }
    }

    tiles.forEach((model, index) => {
      const tile = this.tileFor(model.course.id);
      tile.render(model);
      if (this.list.children[index] !== tile.element) {
        this.list.insertBefore(tile.element, this.list.children[index] ?? null);
      }
    });
  }

  private tileFor(id: string): CourseTile {
    const existing = this.tiles.get(id);
    if (existing) return existing;
    const tile = new CourseTile((courseId) => this.actions.toggleExcluded(courseId));
    this.tiles.set(id, tile);
    return tile;
  }
}
