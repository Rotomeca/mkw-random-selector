import { CourseVisual } from './CourseVisual';
import { h, setClass, setFlag, setText } from './dom';
import { APP_LABELS } from './Labels';
import { LongPress } from './LongPress';
import type { View } from './View';
import type { TileViewModel } from './viewModels';

/** Vignette d'un circuit dans la grille : un vrai bouton (appui long ou, en mode sélection, clic pour exclure). */
export class CourseTile implements View<TileViewModel> {
  readonly element: HTMLElement;
  private readonly button = h('button', { type: 'button', class: 'mk-tile' });
  private readonly visual = new CourseVisual({ loading: 'lazy', centerLine: false });
  private readonly count = h('span', { class: 'caption mk-tile__count' });
  private readonly done = h(
    'span',
    { class: 'mk-tile__done' },
    h('rds-icon', { name: 'check', label: APP_LABELS.alreadyDrawn }),
  );
  private readonly newBadge = h('span', { class: 'caption mk-tile__new' }, APP_LABELS.newBadge);
  private readonly excludedBadge = h(
    'span',
    { class: 'caption mk-tile__excluded' },
    h('rds-icon', { name: 'eye-off' }),
    APP_LABELS.excludedBadge,
  );
  private readonly name = h('span', { class: 'caption mk-tile__name' });
  private readonly cup = h('span', { class: 'caption mk-tile__cup' });
  private model: TileViewModel | null = null;

  constructor(private readonly onToggle: (courseId: string) => void) {
    this.visual.element.append(this.count, this.done, this.newBadge);
    this.button.append(this.visual.element, this.excludedBadge, this.name, this.cup);
    this.element = h('li', { class: 'mk-grid__item' }, this.button);

    const longPress = new LongPress(this.button, {
      isEnabled: () => this.model !== null && !this.model.locked && !this.model.selecting,
      onPressingChange: (pressing) => setClass(this.button, 'is-pressing', pressing),
      onLongPress: () => this.toggle(),
    });
    this.button.addEventListener('click', () => {
      if (longPress.consumeClick()) return;
      if (this.model?.selecting) this.toggle();
    });
  }

  render(model: TileViewModel): void {
    this.model = model;
    this.visual.show(model.course);
    setText(this.name, model.course.name);
    setText(this.cup, model.course.cup);
    setText(this.count, model.count ?? '');
    setFlag(this.count, 'hidden', model.count === null);
    setFlag(this.done, 'hidden', !model.done);
    setFlag(this.newBadge, 'hidden', !model.isNew);
    setFlag(this.excludedBadge, 'hidden', !model.excluded);
    this.button.setAttribute('aria-label', model.label);
    if (model.selecting) this.button.setAttribute('aria-pressed', String(model.excluded));
    else this.button.removeAttribute('aria-pressed');
    setClass(this.button, 'is-hit', model.hit);
    setClass(this.button, 'is-picked', model.picked);
    setClass(this.button, 'is-done', model.done);
    setClass(this.button, 'is-out', model.out);
    setClass(this.button, 'is-excluded', model.excluded);
    setClass(this.button, 'is-editing', model.selecting);
  }

  private toggle(): void {
    if (this.model && !this.model.locked) this.onToggle(this.model.course.id);
  }
}
