import { h, setText } from './dom';
import type { View } from './View';
import type { PageHeaderViewModel } from './viewModels';

/** Titre de page du bureau : surligne, grand titre (« Circuits » ou « Rallyes ») et mention à droite. */
export class PageHeader implements View<PageHeaderViewModel> {
  readonly element: HTMLElement;
  private readonly kicker = h('p', { class: 'caption mk-page-header__kicker' });
  private readonly title = h('h1', { class: 'display mk-page-header__title' });
  private readonly note = h('p', { class: 'helper mk-page-header__note' });

  constructor() {
    this.element = h('header', { class: 'mk-page-header' }, h('div', { class: 'mk-page-header__text' }, this.kicker, this.title), this.note);
  }

  render(model: PageHeaderViewModel): void {
    setText(this.kicker, model.kicker);
    setText(this.title, model.title);
    setText(this.note, model.note);
  }
}
