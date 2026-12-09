import { CourseVisual } from './CourseVisual';
import { h, setClass, setFlag, setText } from './dom';
import { APP_LABELS } from './Labels';
import type { View } from './View';
import type { StageViewModel } from './viewModels';

export class ResultCard implements View<StageViewModel> {
  readonly element: HTMLElement;
  private readonly stage: HTMLElement;
  private readonly visual = new CourseVisual({ loading: 'eager', centerLine: true });
  private readonly kicker = h('p', { class: 'caption mk-result__kicker' });
  private readonly name = h('h2', { class: 'mk-result__name' });
  private readonly cupBadge = h('rds-badge', { tone: 'brand' });
  private readonly countBadge = h('rds-badge', { tone: 'neutral' });
  private readonly categoryBadge = h('rds-badge', { tone: 'accent', appearance: 'bold' });
  private readonly newBadge = h('rds-badge', { tone: 'success', appearance: 'bold' }, APP_LABELS.newBadge);
  private readonly challengeBadge = h('rds-badge', { tone: 'warning', appearance: 'bold', icon: 'star' });
  private readonly hint = h('p', { class: 'helper mk-result__hint' }, APP_LABELS.stageEmptyHint);
  private readonly announcer = h('p', { class: 'mk-visually-hidden', 'aria-live': 'polite' });

  constructor() {
    const placeholder = h('span', { class: 'title mk-result__placeholder', 'aria-hidden': 'true' }, '?');
    this.visual.element.append(placeholder);
    this.stage = h('div', { class: 'mk-result__stage' }, this.visual.element);

    const badges = h('div', { class: 'mk-result__badges' }, this.cupBadge, this.countBadge, this.categoryBadge, this.newBadge, this.challengeBadge, this.hint);
    const info = h('div', { class: 'mk-result__info' }, this.kicker, this.name, badges);
    this.element = h('section', { class: 'mk-result', 'aria-label': APP_LABELS.resultLabel }, this.stage, info, this.announcer);
  }

  render(model: StageViewModel): void {
    this.visual.show(model.course);
    setClass(this.stage, 'is-spinning', model.spinning);
    setClass(this.stage, 'is-revealed', model.revealed);
    setText(this.kicker, model.kicker);
    setText(this.name, model.name);

    const { meta } = model;
    setText(this.cupBadge, meta?.cup ?? '');
    setText(this.countBadge, meta?.count ?? '');
    setText(this.categoryBadge, meta?.category ?? '');
    setFlag(this.cupBadge, 'hidden', meta === null);
    setFlag(this.countBadge, 'hidden', meta === null);
    setFlag(this.newBadge, 'hidden', !meta?.isNew);
    setFlag(this.categoryBadge, 'hidden', meta?.category == null);
    setText(this.challengeBadge, model.challenge ?? '');
    setFlag(this.challengeBadge, 'hidden', model.challenge === null);
    setFlag(this.hint, 'hidden', model.course !== null);

    setText(this.announcer, model.announcement);
  }
}
