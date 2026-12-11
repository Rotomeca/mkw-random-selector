import type { AppActions } from '../application/AppActions';
import type { AppState } from '../application/AppState';
import type { DrawController } from '../application/DrawController';
import type { Store } from '../application/Store';
import { AnnounceOverlay } from './AnnounceOverlay';
import { AppHeader } from './AppHeader';
import { DesktopHeader } from './DesktopHeader';
import { PageHeader } from './PageHeader';
import { ConfirmDialog } from './ConfirmDialog';
import { CourseGrid } from './CourseGrid';
import { DrawButton } from './DrawButton';
import { h } from './dom';
import { HistoryList } from './HistoryList';
import { RallyCard } from './RallyCard';
import { RallyGrid } from './RallyGrid';
import { RallyHistory } from './RallyHistory';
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
  private readonly desktopHeader: DesktopHeader;
  private readonly pageHeader = new PageHeader();
  private readonly result: ResultCard;
  private readonly rallyResult: RallyCard;
  private readonly rallyGrid = new RallyGrid();
  private readonly rallyHistory = new RallyHistory();
  private readonly settings: SettingsPanel;
  private readonly tabs: ViewTabs;
  private readonly grid: CourseGrid;
  private readonly history = new HistoryList();
  private readonly footerButton: DrawButton;
  private readonly notice = new Notice();
  private readonly confirm: ConfirmDialog;
  private readonly announce: AnnounceOverlay;

  constructor(private readonly deps: AppDeps) {
    const { actions, controller, viewport } = deps;
    this.header = new AppHeader(actions);
    this.desktopHeader = new DesktopHeader(actions);
    this.result = new ResultCard(controller, actions);
    this.rallyResult = new RallyCard(controller, actions);
    this.settings = new SettingsPanel(actions, viewport);
    this.tabs = new ViewTabs(actions);
    this.grid = new CourseGrid(actions);
    this.footerButton = new DrawButton(controller, actions);
    this.confirm = new ConfirmDialog(actions);
    this.announce = new AnnounceOverlay(actions, () => this.visibleDrawButton());

    this.element.append(
      this.desktopHeader.element,
      this.header.element,
      this.pageHeader.element,
      this.result.element,
      this.rallyResult.element,
      this.tabs.element,
      h('main', { class: 'mk-content' }, this.grid.element, this.history.element, this.rallyGrid.element, this.rallyHistory.element),
      h('footer', { class: 'mk-footer' }, this.footerButton.element),
      this.settings.element,
      this.settings.drawer.element,
      this.notice.element,
      this.confirm.element,
      this.announce.element,
    );
  }

  mount(root: HTMLElement): void {
    root.replaceChildren(this.element);
    this.render(this.deps.store.state);
    this.deps.store.subscribe((state) => this.render(state));
  }

  /** Le bouton « Tirer » affiché : celui du pied d'écran (mobile) ou celui de la carte du résultat (bureau). */
  private visibleDrawButton(): HTMLElement | null {
    const buttons = [this.footerButton.element, this.result.drawButton.element, this.rallyResult.drawButton.element];
    return buttons.find((button) => button.offsetParent !== null) ?? null;
  }

  private render(state: AppState): void {
    const model = this.deps.viewModels.create(state);
    this.element.dataset['view'] = model.view;
    this.header.render(model.header);
    this.desktopHeader.render(model.view);
    this.pageHeader.render(model.header.page);
    this.result.render(model.stage);
    this.rallyResult.render(model.rallyStage);
    this.settings.render(model.settings);
    this.tabs.render(model.view);
    this.grid.render(model.grid);
    this.history.render(model.history);
    this.rallyGrid.render(model.rallyGrid);
    this.rallyHistory.render(model.rallyHistory);
    this.footerButton.render({ busy: model.busy, finishing: model.finishing, kind: model.view === 'survie' ? 'rally' : 'course' });
    this.notice.render(model.notice);
    this.confirm.render(model.confirmText);
    this.announce.render(model.announce);
  }
}
