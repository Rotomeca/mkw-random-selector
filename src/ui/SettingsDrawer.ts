import type { AppActions } from '../application/AppActions';
import { h } from './dom';
import { APP_LABELS } from './Labels';

/**
 * Tiroir des réglages du bureau (`rds-drawer`). Il accueille le contenu du panneau de réglages
 * et signale sa fermeture (Échap, voile, bouton) pour que l'état reste juste : sans cela, la secousse
 * resterait bloquée par « réglages ouverts ».
 */
export class SettingsDrawer {
  readonly element = h('rds-drawer', { heading: APP_LABELS.settingsTitle, placement: 'end' });

  constructor(actions: AppActions) {
    const onClose = (): void => actions.closeSettings();
    this.element.addEventListener('rds-dialog:close', onClose);
    this.element.addEventListener('close', onClose);
  }

  /** Place le contenu des réglages dans le tiroir. */
  host(content: HTMLElement): void {
    if (content.parentElement !== this.element) this.element.append(content);
  }

  setOpen(open: boolean): void {
    if (open && !this.element.open) this.element.show();
    else if (!open && this.element.open) this.element.close();
  }
}
