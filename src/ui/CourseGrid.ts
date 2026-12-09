import { CourseTile } from './CourseTile';
import { h, setText } from './dom';
import { APP_LABELS } from './Labels';
import type { View } from './View';
import type { GridViewModel } from './viewModels';

/** Grille des circuits du pool : les vignettes sont créées une fois puis réutilisées, sans clignotement. */
export class CourseGrid implements View<GridViewModel> {
  readonly element: HTMLElement;
  private readonly poolLine = h('p', { class: 'caption mk-grid__pool' });
  private readonly list = h('ul', { class: 'mk-grid__list' });
  private readonly tiles = new Map<string, CourseTile>();

  constructor() {
    this.element = h(
      'section',
      { class: 'mk-grid', 'aria-label': APP_LABELS.gridLabel },
      h('div', { class: 'mk-grid__head' }, h('h2', { class: 'mk-section-title' }, APP_LABELS.gridTitle), this.poolLine),
      this.list,
    );
  }

  render({ poolLine, tiles }: GridViewModel): void {
    setText(this.poolLine, poolLine);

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
    const tile = new CourseTile();
    this.tiles.set(id, tile);
    return tile;
  }
}
