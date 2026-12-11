import type { AppActions } from '../application/AppActions';
import type { DrawController } from '../application/DrawController';
import { DrawButton } from './DrawButton';
import { h, setClass, setFlag, setText } from './dom';
import { APP_LABELS } from './Labels';
import { sceneBackground } from './sceneStyle';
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
  private readonly stops = h('ol', { class: 'mk-result__stops' });
  private readonly statLine = h('p', { class: 'helper mk-result__stat' });
  readonly drawButton: DrawButton;

  constructor(controller: DrawController, actions: AppActions) {
    this.drawButton = new DrawButton(controller, actions);
    const placeholder = h('span', { class: 'title mk-result__placeholder', 'aria-hidden': 'true' }, '?');
    this.visual.element.append(placeholder);
    const visualBox = h('div', { class: 'mk-result__visual' }, this.visual.element);
    this.stage = h('div', { class: 'mk-result__stage' }, visualBox, this.stops);

    const badges = h('div', { class: 'mk-result__badges' }, this.rallyBadge, this.countBadge, this.newBadge, this.hint);
    const buttons = h('div', { class: 'mk-result__actions' }, this.drawButton.element, this.statLine);
    const info = h('div', { class: 'mk-result__info' }, this.kicker, this.name, this.route, badges, buttons);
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
    this.renderStops(model);
    this.drawButton.render(model.draw);
    setText(this.statLine, model.statLine);
  }

  private stopsKey = '';

  /** Les 6 étapes (grille de 3 colonnes sur bureau) : vignette, libellé, nom. */
  private renderStops({ stops }: RallyStageViewModel): void {
    const key = stops.map((stop) => `${stop.label}${stop.name}`).join('|');
    if (key === this.stopsKey) return;
    this.stopsKey = key;
    this.stops.replaceChildren(
      ...stops.map((stop) =>
        h(
          'li',
          { class: 'mk-result__stop' },
          h('span', {
            class: 'mk-result__stop-thumb',
            'aria-hidden': 'true',
            ...(stop.scene ? { style: `background: ${sceneBackground(stop.scene)}` } : {}),
          }),
          h('span', { class: 'mk-result__stop-text' }, h('span', { class: 'caption mk-result__stop-label' }, stop.label), h('span', { class: 'label' }, stop.name)),
        ),
      ),
    );
  }
}
