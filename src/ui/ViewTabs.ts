import type { AppActions } from '../application/AppActions';
import { VIEWS, type View as AppView } from '../application/AppState';
import { h } from './dom';
import { APP_LABELS } from './Labels';
import type { View } from './View';

const TAB_LABELS: Readonly<Record<AppView, string>> = {
  circuits: APP_LABELS.tabCircuits,
  history: APP_LABELS.tabHistory,
  survie: APP_LABELS.tabSurvie,
};

function isAppView(value: string): value is AppView {
  return VIEWS.some((view) => view === value);
}

export class ViewTabs implements View<AppView> {
  readonly element: HTMLElement;
  private readonly control = h('rds-segmented-control', { name: 'vue', label: APP_LABELS.tabsLabel, full: true });

  constructor(actions: AppActions) {
    this.control.append(...VIEWS.map((view) => h('option', { value: view }, TAB_LABELS[view])));
    this.control.addEventListener('change', () => {
      const { value } = this.control;
      if (isAppView(value)) actions.setView(value);
    });
    this.element = h('div', { class: 'mk-tabs' }, this.control);
  }

  render(view: AppView): void {
    if (this.control.value !== view) this.control.value = view;
  }
}
