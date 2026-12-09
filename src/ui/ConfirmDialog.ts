import type { AppActions } from '../application/AppActions';
import { h, setText } from './dom';
import { APP_LABELS } from './Labels';
import type { View } from './View';

/** Confirmation avant de remplacer les données par celles d'un fichier. `<dialog>` modal, rôle `alertdialog`. */
export class ConfirmDialog implements View<string | null> {
  readonly element: HTMLDialogElement;
  private readonly text = h('p', { class: 'body mk-dialog__text' });

  constructor(actions: AppActions) {
    const cancel = h('rds-tertiary-button', {}, APP_LABELS.confirmCancel);
    const replace = h('rds-primary-button', { 'icon-before': 'cloud-upload' }, APP_LABELS.confirmReplace);
    cancel.addEventListener('click', () => actions.cancelImport());
    replace.addEventListener('click', () => actions.confirmImport());

    this.element = h(
      'dialog',
      { class: 'mk-dialog', role: 'alertdialog', 'aria-labelledby': 'mk-confirm-title', 'aria-describedby': 'mk-confirm-text' },
      h('h2', { id: 'mk-confirm-title', class: 'title mk-dialog__title' }, APP_LABELS.confirmTitle),
      this.text,
      h('div', { class: 'mk-dialog__actions' }, cancel, replace),
    );
    this.text.id = 'mk-confirm-text';
    // Échap referme la boîte : on le traduit en annulation.
    this.element.addEventListener('close', () => actions.cancelImport());
  }

  render(message: string | null): void {
    if (message === null) {
      if (this.element.open) this.element.close();
      return;
    }
    setText(this.text, message);
    if (!this.element.open) this.element.showModal();
  }
}
