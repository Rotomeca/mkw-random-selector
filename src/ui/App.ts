import type { AppActions } from '../application/AppActions';
import type { AppState } from '../application/AppState';
import type { DrawController } from '../application/DrawController';
import type { Store } from '../application/Store';
import { AppHeader } from './AppHeader';
import { ConfirmDialog } from './ConfirmDialog';
import { CourseGrid } from './CourseGrid';
import { DrawButton } from './DrawButton';
import { h } from './dom';
import { HistoryList } from './HistoryList';
import { Notice } from './Notice';
import { ResultCard } from './ResultCard';
import { SettingsPanel } from './SettingsPanel';
import { ViewTabs } from './ViewTabs';
import type { ViewModelFactory } from './viewModels';
import type { WideViewport } from './WideViewport';

export interface AppDeps {
  readonly store: Store<AppState>;
  readonly actions: AppActions;
  readonly controller: DrawController;
  readonly viewModels: ViewModelFactory;
  readonly viewport: WideViewport;
}

/** Racine de l'interface : assemble les vues et les met à jour à chaque changement d'état. */
export class App {
  private readonly element = h('div', { class: 'mk-app' });
  private readonly header: AppHeader;
  private readonly result = new ResultCard();
  private readonly settings: SettingsPanel;
  private readonly tabs: ViewTabs;
  private readonly grid: CourseGrid;
  private readonly history = new HistoryList();
  private readonly footerButton: DrawButton;
  private readonly notice = new Notice();
  private readonly confirm: ConfirmDialog;

  constructor(private readonly deps: AppDeps) {
    const { actions, controller, viewport } = deps;
    this.header = new AppHeader(actions);
    this.settings = new SettingsPanel(actions, controller, viewport);
    this.tabs = new ViewTabs(actions);
    this.grid = new CourseGrid(actions);
    this.footerButton = new DrawButton(controller, actions);
    this.confirm = new ConfirmDialog(actions);

    this.element.append(
      this.header.element,
      this.result.element,
      this.settings.element,
      this.tabs.element,
      h('main', { class: 'mk-content' }, this.grid.element, this.history.element),
      h('footer', { class: 'mk-footer' }, this.footerButton.element),
      this.notice.element,
      this.confirm.element,
    );
  }

  mount(root: HTMLElement): void {
    root.replaceChildren(this.element);
    this.render(this.deps.store.state);
    this.deps.store.subscribe((state) => this.render(state));
  }

  private render(state: AppState): void {
    const model = this.deps.viewModels.create(state);
    this.element.dataset['view'] = model.view;
    this.header.render(model.header);
    this.result.render(model.stage);
    this.settings.render(model.settings);
    this.tabs.render(model.view);
    this.grid.render(model.grid);
    this.history.render(model.history);
    this.footerButton.render({ busy: model.busy, finishing: model.finishing });
    this.notice.render(model.notice);
    this.confirm.render(model.confirmText);
  }
}
