import type { AppActions } from '../application/AppActions';
import { h, setText } from './dom';
import { APP_LABELS } from './Labels';
import type { View } from './View';
import type { HeaderViewModel } from './viewModels';

export class AppHeader implements View<HeaderViewModel> {
  readonly element: HTMLElement;
  private readonly summary = h('p', { class: 'caption mk-header__summary' });
  /** Bouton qui ouvre ou referme le panneau de réglages (visible sur mobile seulement). */
  readonly settingsButton = h('rds-icon-button', { icon: 'settings', label: APP_LABELS.openSettings });

  constructor(actions: AppActions) {
    this.settingsButton.addEventListener('click', () => actions.openSettings());
    this.element = h(
      'header',
      { class: 'mk-header' },
      h('p', { class: 'caption mk-header__kicker' }, APP_LABELS.kicker),
      h('div', { class: 'mk-header__text' }, h('h1', { class: 'mk-header__title' }, APP_LABELS.appName), this.summary),
      h('p', { class: 'mk-header__intro' }, APP_LABELS.intro),
      this.settingsButton,
    );
  }

  render(model: HeaderViewModel): void {
    setText(this.summary, model.summary);
  }
}
