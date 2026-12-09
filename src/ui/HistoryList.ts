import { CourseVisual } from './CourseVisual';
import { h, setFlag } from './dom';
import { APP_LABELS } from './Labels';
import type { View } from './View';
import type { HistoryItemViewModel } from './viewModels';

function createItem({ course, num, challenge }: HistoryItemViewModel): HTMLElement {
  const visual = new CourseVisual({ loading: 'lazy', centerLine: false });
  visual.show(course);
  return h(
    'li',
    { class: 'mk-history__item' },
    visual.element,
    h(
      'div',
      { class: 'mk-history__text' },
      h('span', { class: 'label mk-history__name' }, course.name),
      h('span', { class: 'caption mk-history__cup' }, course.cup),
      ...(challenge === null
        ? []
        : [h('span', { class: 'caption mk-history__challenge' }, h('rds-icon', { name: 'star' }), challenge)]),
    ),
    h('span', { class: 'caption mk-history__num' }, num),
  );
}

export class HistoryList implements View<readonly HistoryItemViewModel[]> {
  readonly element: HTMLElement;
  private readonly empty = h('p', { class: 'body mk-history__empty' }, APP_LABELS.noHistory);
  private readonly list = h('ol', { class: 'mk-history__list' });
  private lastKey = '';

  constructor() {
    this.element = h(
      'section',
      { class: 'mk-history', 'aria-label': APP_LABELS.historyLabel },
      h('h2', { class: 'mk-section-title' }, APP_LABELS.historyTitle),
      this.empty,
      this.list,
    );
  }

  render(items: readonly HistoryItemViewModel[]): void {
    setFlag(this.empty, 'hidden', items.length > 0);
    const key = items.map((item) => `${item.course.id}${item.num}${item.challenge ?? ''}`).join('|');
    if (key === this.lastKey) return;
    this.lastKey = key;
    this.list.replaceChildren(...items.map(createItem));
  }
}
