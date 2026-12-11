import { h, setClass, setFlag, setText } from './dom';
import { APP_LABELS } from './Labels';
import { RallyVisual } from './RallyVisual';
import type { View } from './View';
import type { RallyStageViewModel } from './viewModels';

/** Carte du haut dans l'onglet Survie : le bandeau du rallye, son nom, son parcours et ses badges. */
export class RallyCard implements View<RallyStageViewModel> {
  readonly element: HTMLElement;
  private readonly stage: HTMLElement;
  private readonly visual = new RallyVisual({ loading: 'eager', emblem: true });
  private readonly kicker = h('p', { class: 'caption mk-result__kicker' });
  private readonly name = h('h2', { class: 'mk-result__name' });
  private readonly route = h('p', { class: 'caption mk-result__route' });
  private readonly rallyBadge = h('rds-badge', { tone: 'brand' });
  private readonly countBadge = h('rds-badge', { tone: 'neutral' });
  private readonly newBadge = h('rds-badge', { tone: 'success', appearance: 'bold' }, APP_LABELS.newBadge);
  private readonly hint = h('p', { class: 'helper mk-result__hint' });
  private readonly announcer = h('p', { class: 'mk-visually-hidden', 'aria-live': 'polite' });

  constructor() {
    const placeholder = h('span', { class: 'title mk-result__placeholder', 'aria-hidden': 'true' }, '?');
    this.visual.element.append(placeholder);
    this.stage = h('div', { class: 'mk-result__stage' }, this.visual.element);

    const badges = h('div', { class: 'mk-result__badges' }, this.rallyBadge, this.countBadge, this.newBadge, this.hint);
    const info = h('div', { class: 'mk-result__info' }, this.kicker, this.name, this.route, badges);
    this.element = h(
      'section',
      { class: 'mk-result mk-result--rally', 'aria-label': APP_LABELS.rallyResultLabel },
      this.stage,
      info,
      this.announcer,
    );
  }

  render(model: RallyStageViewModel): void {
    this.visual.show(model.rally);
    setClass(this.stage, 'is-spinning', model.spinning);
    setClass(this.stage, 'is-revealed', model.revealed);
    setText(this.kicker, model.kicker);
    setText(this.name, model.name);
    setText(this.route, model.route);
    setFlag(this.route, 'hidden', model.route === '');

    const { meta } = model;
    setText(this.rallyBadge, meta?.badge ?? '');
    setText(this.countBadge, meta?.count ?? '');
    setFlag(this.rallyBadge, 'hidden', meta === null);
    setFlag(this.countBadge, 'hidden', meta === null);
    setFlag(this.newBadge, 'hidden', !meta?.isNew);
    setText(this.hint, model.hint);
    setFlag(this.hint, 'hidden', model.hint === '');
    setText(this.announcer, model.announcement);
  }
}
