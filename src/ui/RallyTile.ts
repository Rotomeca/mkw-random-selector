import { h, setClass, setFlag, setText } from './dom';
import { APP_LABELS } from './Labels';
import { RallyVisual } from './RallyVisual';
import type { View } from './View';
import type { RallyTileViewModel } from './viewModels';

/** Vignette d'un rallye dans la grille : bandeau, nom, « Départ → Arrivée », compteur et coche du cycle. */
export class RallyTile implements View<RallyTileViewModel> {
  readonly element: HTMLElement;
  private readonly visual = new RallyVisual({ loading: 'lazy', emblem: true });
  private readonly count = h('span', { class: 'caption mk-tile__count' });
  private readonly done = h(
    'span',
    { class: 'mk-tile__done' },
    h('rds-icon', { name: 'check', label: APP_LABELS.alreadyDrawn }),
  );
  private readonly newBadge = h('span', { class: 'caption mk-tile__new' }, APP_LABELS.newBadge);
  private readonly name = h('span', { class: 'label mk-rally__name' });
  private readonly ends = h('span', { class: 'caption mk-rally__ends' });
  private readonly version = h('span', { class: 'caption mk-rally__version' });

  constructor() {
    this.visual.element.append(this.count, this.done, this.newBadge);
    const text = h('span', { class: 'mk-rally__text' }, this.name, this.ends, this.version);
    this.element = h('li', { class: 'mk-tile mk-rally' }, this.visual.element, text);
  }

  render(model: RallyTileViewModel): void {
    this.visual.show(model.rally);
    setText(this.name, model.rally.name);
    setText(this.ends, model.ends);
    setText(this.version, model.version);
    setText(this.count, model.count ?? '');
    setFlag(this.count, 'hidden', model.count === null);
    setFlag(this.done, 'hidden', !model.done);
    setFlag(this.newBadge, 'hidden', !model.isNew);
    setClass(this.element, 'is-hit', model.hit);
    setClass(this.element, 'is-picked', model.picked);
    setClass(this.element, 'is-done', model.done);
    setClass(this.element, 'is-out', model.out);
  }
}
