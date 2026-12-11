import { h, setFlag, setText } from './dom';
import { APP_LABELS } from './Labels';
import { RallyTile } from './RallyTile';
import type { View } from './View';
import type { RallyGridViewModel } from './viewModels';

/** Grille des rallyes : les vignettes sont créées une fois puis réutilisées, sans clignotement. */
export class RallyGrid implements View<RallyGridViewModel> {
  readonly element: HTMLElement;
  private readonly title = h('h2', { class: 'mk-section-title' });
  private readonly statLine = h('p', { class: 'caption mk-grid__pool' });
  private readonly newLine = h('rds-badge', { tone: 'success', size: 'sm', dot: true });
  private readonly list = h('ul', { class: 'mk-grid__list mk-rally__list', 'aria-label': APP_LABELS.ralliesLabel });
  private readonly tiles: RallyTile[] = [];

  constructor() {
    this.element = h(
      'section',
      { class: 'mk-rallies' },
      h('div', { class: 'mk-grid__head' }, this.title, this.statLine, this.newLine),
      this.list,
    );
  }

  render({ statLine, newLine, tiles }: RallyGridViewModel): void {
    setText(this.title, APP_LABELS.ralliesTitle(tiles.length));
    setText(this.statLine, statLine);
    setText(this.newLine, newLine ?? '');
    setFlag(this.newLine, 'hidden', newLine === null);

    tiles.forEach((model, index) => {
      const tile = (this.tiles[index] ??= new RallyTile());
      tile.render(model);
      if (this.list.children[index] !== tile.element) this.list.insertBefore(tile.element, this.list.children[index] ?? null);
    });
  }
}
