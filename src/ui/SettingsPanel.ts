import type { AppActions } from '../application/AppActions';
import {
  DRAW_MODES,
  isDrawMode,
  TOGGLEABLE_CATEGORIES,
  type ToggleableCategory,
} from '../domain/DrawSettings';
import { h, setFlag, setText } from './dom';
import { APP_LABELS, MODE_LABELS } from './Labels';
import { SettingsDrawer } from './SettingsDrawer';
import type { View } from './View';
import type { WideViewport } from './WideViewport';
import type { SettingsViewModel } from './viewModels';

/**
 * Réglages du tirage. Sur mobile : feuille modale qui monte du bas (`<dialog>` natif).
 * Sur écran large : tiroir (`rds-drawer`, voir `SettingsDrawer`). Le même contenu sert aux deux
 * et passe de l'un à l'autre quand la largeur change.
 */
export class SettingsPanel implements View<SettingsViewModel> {
  readonly element: HTMLDialogElement;
  /** Tiroir du bureau : à insérer dans la page à côté de `element`. */
  readonly drawer: SettingsDrawer;
  private readonly content: HTMLElement;
  private readonly modeControl = h('rds-segmented-control', { name: 'mode', label: APP_LABELS.modeTitle, full: true });
  private readonly help = h('p', { class: 'helper mk-settings__muted' });
  private readonly statLine = h('p', { class: 'label mk-settings__stat' });
  private readonly totalLine = h('p', { class: 'helper mk-settings__muted' });
  private readonly resetButton = h('rds-tertiary-button', { 'icon-before': 'trash-2' }, APP_LABELS.reset);
  private readonly exportButton = h('rds-tertiary-button', { 'icon-before': 'download' }, APP_LABELS.export);
  private readonly importButton = h('rds-tertiary-button', { 'icon-before': 'cloud-upload' }, APP_LABELS.import);
  private readonly soundSwitch = h('rds-switch', { name: 'sons' }, APP_LABELS.soundSwitch);
  private readonly announceSwitch = h('rds-switch', { name: 'annonce' }, APP_LABELS.announceSwitch);
  private readonly shakeSwitch = h('rds-switch', { name: 'secouer' });
  private readonly shakeHelp = h('p', { class: 'helper mk-settings__muted mk-settings__wide-only' }, APP_LABELS.shakeWideHelp);
  private readonly wakeSwitch = h('rds-switch', { name: 'ecran' }, APP_LABELS.wakeLockSwitch);
  private readonly selectSwitch = h('rds-switch', { name: 'exclure' }, APP_LABELS.selectLabel);
  private readonly excludedText = h('span', { class: 'helper mk-settings__muted' });
  private readonly excludedRow = h('div', { class: 'mk-settings__row' });
  private readonly switches = new Map<ToggleableCategory, HTMLElementTagNameMap['rds-switch']>();
  private open = false;

  constructor(
    private readonly actions: AppActions,
    private readonly viewport: WideViewport,
  ) {
    this.element = h('dialog', { class: 'mk-settings', 'aria-label': APP_LABELS.openSettings });
    this.drawer = new SettingsDrawer(actions);
    this.content = this.buildContent();
    this.element.append(this.content);
    this.bindEvents();
  }

  render(model: SettingsViewModel): void {
    this.open = model.open;
    if (this.modeControl.value !== model.mode) this.modeControl.value = model.mode;
    setText(this.help, model.help);
    setText(this.statLine, model.statLine);
    setText(this.totalLine, model.totalLine);
    setFlag(this.resetButton, 'disabled', model.busy);
    setFlag(this.importButton, 'disabled', model.busy);
    setText(this.shakeSwitch, this.viewport.isWide() ? APP_LABELS.shakeSwitchWide : APP_LABELS.shakeSwitchMobile);
    if (this.shakeSwitch.checked !== model.shake) this.shakeSwitch.checked = model.shake;
    if (this.wakeSwitch.checked !== model.wakeLock) this.wakeSwitch.checked = model.wakeLock;
    if (this.announceSwitch.checked !== model.announce) this.announceSwitch.checked = model.announce;
    if (this.soundSwitch.checked !== model.sound) this.soundSwitch.checked = model.sound;
    setFlag(this.selectSwitch, 'disabled', model.busy);
    if (this.selectSwitch.checked !== model.selecting) this.selectSwitch.checked = model.selecting;
    setFlag(this.excludedRow, 'hidden', model.excludedLine === null);
    setText(this.excludedText, model.excludedLine ?? '');

    for (const entry of model.switches) {
      const control = this.switches.get(entry.category);
      if (!control) continue;
      setText(control, entry.label);
      if (control.checked !== entry.checked) control.checked = entry.checked;
    }
    this.syncDialog();
  }

  private buildContent(): HTMLElement {
    this.modeControl.append(...DRAW_MODES.map((mode) => h('option', { value: mode }, MODE_LABELS[mode].label)));

    const closeButton = h('rds-icon-button', { icon: 'x', label: APP_LABELS.closeSettings, class: 'mk-settings__close' });
    closeButton.addEventListener('click', () => this.actions.closeSettings());

    for (const category of TOGGLEABLE_CATEGORIES) {
      const control = h('rds-switch', { name: category });
      control.addEventListener('change', () => this.actions.setCategoryEnabled(category, control.checked));
      this.switches.set(category, control);
    }

    const resetExclusions = h('rds-tertiary-button', { size: 'sm', 'icon-before': 'refresh-cw' }, APP_LABELS.resetExclusions);
    resetExclusions.addEventListener('click', () => this.actions.resetExclusions());
    this.excludedRow.append(this.excludedText, resetExclusions);
    // Le gestionnaire appelle directement l'action : la permission iOS exige le geste utilisateur.
    this.shakeSwitch.addEventListener('change', () => this.actions.setShakeEnabled(this.shakeSwitch.checked));
    this.wakeSwitch.addEventListener('change', () => void this.actions.setWakeLockEnabled(this.wakeSwitch.checked));
    this.announceSwitch.addEventListener('change', () => this.actions.setAnnounceEnabled(this.announceSwitch.checked));
    this.soundSwitch.addEventListener('change', () => this.actions.setSoundEnabled(this.soundSwitch.checked));
    this.selectSwitch.addEventListener('change', () => this.actions.setSelecting(this.selectSwitch.checked));

    return h(
      'div',
      { class: 'mk-settings__inner' },
      h('div', { class: 'mk-settings__head' }, h('h2', { class: 'mk-settings__title' }, APP_LABELS.settingsTitle), closeButton),
      h(
        'div',
        { class: 'mk-settings__group' },
        h('span', { class: 'label' }, APP_LABELS.modeTitle),
        this.modeControl,
        this.help,
        h('p', { class: 'helper mk-settings__muted' }, APP_LABELS.modeApplies),
      ),
      this.section(APP_LABELS.coursesTitle, ...this.switches.values(), this.selectSwitch, this.excludedRow),
      this.section(
        APP_LABELS.experienceTitle,
        this.soundSwitch,
        this.announceSwitch,
        this.shakeSwitch,
        this.shakeHelp,
        this.wakeSwitch,
      ),
      // Sur bureau, le mode clair ou sombre est dans l'en-tête : cette section n'est affichée que sur mobile.
      this.sectionWithClass(
        'mk-settings__switches mk-settings__display',
        APP_LABELS.displayTitle,
        h('rds-theme-switcher', {
          label: APP_LABELS.themeLabel,
          'hide-ambiance': true,
          full: true,
        }),
      ),
      h('div', { class: 'mk-settings__stats' }, this.statLine, this.totalLine),
      h(
        'div',
        { class: 'mk-settings__data' },
        h('h3', { class: 'label mk-settings__subtitle' }, APP_LABELS.dataTitle),
        this.exportButton,
        this.importButton,
        this.resetButton,
      ),
    );
  }

  /** Section de réglages : un titre, puis ses contrôles. */
  private section(title: string, ...controls: HTMLElement[]): HTMLElement {
    return this.sectionWithClass('mk-settings__switches', title, ...controls);
  }

  private sectionWithClass(className: string, title: string, ...controls: HTMLElement[]): HTMLElement {
    return h('div', { class: className }, h('h3', { class: 'label mk-settings__subtitle' }, title), ...controls);
  }

  private bindEvents(): void {
    this.modeControl.addEventListener('change', () => {
      const { value } = this.modeControl;
      if (isDrawMode(value)) this.actions.setMode(value);
    });
    this.resetButton.addEventListener('click', () => this.actions.resetCounters());
    this.exportButton.addEventListener('click', () => void this.actions.exportState());
    this.importButton.addEventListener('click', () => void this.actions.chooseImportFile());

    // Clic sur le voile (hors du contenu) ou touche Échap : on referme la feuille.
    this.element.addEventListener('click', (event) => {
      if (event.target === this.element) this.actions.closeSettings();
    });
    this.element.addEventListener('close', () => {
      if (!this.viewport.isWide()) this.actions.closeSettings();
    });
    this.viewport.onChange(() => {
      this.syncDialog();
      setText(this.shakeSwitch, this.viewport.isWide() ? APP_LABELS.shakeSwitchWide : APP_LABELS.shakeSwitchMobile);
    });
  }

  /** Feuille modale sur mobile, tiroir sur écran large : le contenu va là où la largeur le demande. */
  private syncDialog(): void {
    const dialog = this.element;
    if (this.viewport.isWide()) {
      if (dialog.open) dialog.close();
      this.drawer.host(this.content);
      this.drawer.setOpen(this.open);
      return;
    }
    this.drawer.setOpen(false);
    if (this.content.parentElement !== dialog) dialog.append(this.content);
    if (this.open && !dialog.open) dialog.showModal();
    else if (!this.open && dialog.open) dialog.close();
  }
}
