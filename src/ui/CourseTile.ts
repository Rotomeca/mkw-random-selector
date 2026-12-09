import { CourseVisual } from './CourseVisual';
import { h, setClass, setFlag, setText } from './dom';
import { APP_LABELS } from './Labels';
import type { View } from './View';
import type { TileViewModel } from './viewModels';

/** Vignette d'un circuit dans la grille. */
export class CourseTile implements View<TileViewModel> {
  readonly element: HTMLElement;
  private readonly visual = new CourseVisual({ loading: 'lazy', centerLine: false });
  private readonly count = h('span', { class: 'caption mk-tile__count' });
  private readonly done = h(
    'span',
    { class: 'mk-tile__done' },
    h('rds-icon', { name: 'check', label: APP_LABELS.alreadyDrawn }),
  );
  private readonly name = h('span', { class: 'caption mk-tile__name' });
  private readonly cup = h('span', { class: 'caption mk-tile__cup' });

  constructor() {
    this.visual.element.append(this.count, this.done);
    this.element = h('li', { class: 'mk-tile' }, this.visual.element, this.name, this.cup);
  }

  render(model: TileViewModel): void {
    this.visual.show(model.course);
    setText(this.name, model.course.name);
    setText(this.cup, model.course.cup);
    setText(this.count, model.count ?? '');
    setFlag(this.count, 'hidden', model.count === null);
    setFlag(this.done, 'hidden', !model.done);
    setClass(this.element, 'is-hit', model.hit);
    setClass(this.element, 'is-picked', model.picked);
    setClass(this.element, 'is-done', model.done);
    setClass(this.element, 'is-out', model.out);
  }
}
