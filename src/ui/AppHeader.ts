import type { AppActions } from '../application/AppActions';
import { h, setText } from './dom';
import { APP_LABELS } from './Labels';
import type { View } from './View';
import type { HeaderViewModel } from './viewModels';

/** En-tête mobile : titre, résumé, mode clair ou sombre et bouton des réglages (le bureau a son propre en-tête). */
export class AppHeader implements View<HeaderViewModel> {
  readonly element: HTMLElement;
  private readonly summary = h('p', { class: 'caption mk-header__summary' });
  readonly settingsButton = h('rds-icon-button', { icon: 'settings', label: APP_LABELS.openSettings });

  constructor(actions: AppActions) {
    this.settingsButton.addEventListener('click', () => actions.openSettings());
    this.element = h(
      'header',
      { class: 'mk-header' },
      h('div', { class: 'mk-header__text' }, h('p', { class: 'mk-header__title' }, APP_LABELS.appName), this.summary),
      h('rds-theme-switcher', {
        label: APP_LABELS.themeLabel,
        'icon-only': true,
        'hide-labels': true,
        'hide-ambiance': true,
      }),
      this.settingsButton,
    );
  }

  render(model: HeaderViewModel): void {
    setText(this.summary, model.summary);
  }
}
