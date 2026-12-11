import type { AppActions } from '../application/AppActions';
import type { View as AppView } from '../application/AppState';
import { h } from './dom';
import { APP_LABELS } from './Labels';
import type { View } from './View';

/** Onglet du bureau : « Circuits » (qui couvre aussi l'historique mobile) ou « Rallyes ». */
function tabOf(view: AppView): 'circuits' | 'survie' {
  return view === 'survie' ? 'survie' : 'circuits';
}

/**
 * En-tête du bureau (`rds-header`) : marque, choix « Que tirer ? », mode clair ou sombre,
 * bouton des réglages. Masqué sur mobile, qui garde son propre en-tête.
 */
export class DesktopHeader implements View<AppView> {
  readonly element: HTMLElement;
  private readonly control = h('rds-segmented-control', { name: 'tirer', label: APP_LABELS.deskTabsLabel });
  readonly settingsButton = h('rds-icon-button', { icon: 'settings', label: APP_LABELS.openSettings });

  constructor(actions: AppActions) {
    this.control.style.minWidth = '240px';
    this.control.append(
      h('option', { value: 'circuits', 'data-icon': 'map-pin' }, APP_LABELS.deskTabCourses),
      h('option', { value: 'survie', 'data-icon': 'star' }, APP_LABELS.deskTabRallies),
    );
    this.control.addEventListener('change', () => {
      const { value } = this.control;
      if (value === 'circuits' || value === 'survie') actions.setView(value);
    });
    this.settingsButton.addEventListener('click', () => actions.openSettings());

    const brand = h(
      'a',
      { slot: 'brand', href: '#', class: 'title mk-brand' },
      h('rds-icon', { name: 'refresh-cw', class: 'mk-brand__icon' }),
      APP_LABELS.brand,
    );
    brand.addEventListener('click', (event) => {
      event.preventDefault();
      actions.setView('circuits');
      window.scrollTo({ top: 0 });
    });

    const themeSwitcher = h('rds-theme-switcher', {
      label: APP_LABELS.themeLabel,
      'icon-only': true,
      'hide-labels': true,
      'hide-ambiance': true,
    });
    const tools = h('rds-flexbox', { slot: 'actions', gap: '6', align: 'center', wrap: true }, this.control, themeSwitcher, this.settingsButton);
    this.element = h('rds-header', { sticky: true, 'menu-label': 'Menu', class: 'mk-desk-header' }, brand, tools);
  }

  render(view: AppView): void {
    const tab = tabOf(view);
    if (this.control.value !== tab) this.control.value = tab;
  }
}
