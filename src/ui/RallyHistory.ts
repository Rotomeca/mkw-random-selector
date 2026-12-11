import { h, setFlag } from './dom';
import { APP_LABELS } from './Labels';
import { RallyVisual } from './RallyVisual';
import type { View } from './View';
import type { RallyHistoryItemViewModel } from './viewModels';

function createItem({ rally, route, num }: RallyHistoryItemViewModel): HTMLElement {
  const visual = new RallyVisual({ loading: 'lazy', emblem: true });
  visual.show(rally);
  return h(
    'li',
    { class: 'mk-history__item mk-history__item--rally' },
    visual.element,
    h(
      'div',
      { class: 'mk-history__text' },
      h('span', { class: 'label mk-history__name' }, rally.name),
      h('span', { class: 'caption mk-history__cup' }, route),
    ),
    h('span', { class: 'caption mk-history__num' }, num),
  );
}

/** « Derniers rallyes » : bandeau, nom, parcours et numéro du tirage. */
export class RallyHistory implements View<readonly RallyHistoryItemViewModel[]> {
  readonly element: HTMLElement;
  private readonly empty = h('p', { class: 'helper mk-history__empty' }, APP_LABELS.noRallyHistory);
  private readonly list = h('ol', { class: 'mk-history__list' });
  private lastKey = '';

  constructor() {
    this.element = h(
      'section',
      { class: 'mk-history mk-rallies', 'aria-label': APP_LABELS.rallyHistoryTitle },
      h('h3', { class: 'label mk-rally__history-title' }, APP_LABELS.rallyHistoryTitle),
      this.empty,
      this.list,
    );
  }

  render(items: readonly RallyHistoryItemViewModel[]): void {
    setFlag(this.empty, 'hidden', items.length > 0);
    const key = items.map((item) => `${item.rally.id}${item.num}`).join('|');
    if (key === this.lastKey) return;
    this.lastKey = key;
    this.list.replaceChildren(...items.map(createItem));
  }
}
