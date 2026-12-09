import type { AppActions } from '../application/AppActions';
import type { DrawController } from '../application/DrawController';
import { h, setFlag, setText } from './dom';
import { APP_LABELS } from './Labels';
import type { View } from './View';

export interface DrawButtonModel {
  readonly busy: boolean;
  /** Le bouton termine la sélection des circuits exclus au lieu de lancer un tirage. */
  readonly finishing: boolean;
}

export class DrawButton implements View<DrawButtonModel> {
  readonly element = h('rds-primary-button', { size: 'lg', 'icon-before': 'refresh-cw' }, APP_LABELS.draw);
  private finishing = false;

  constructor(controller: DrawController, actions: AppActions) {
    this.element.addEventListener('click', () => {
      if (this.finishing) actions.setSelecting(false);
      else controller.draw();
    });
  }

  render({ busy, finishing }: DrawButtonModel): void {
    this.finishing = finishing;
    setText(this.element, finishing ? APP_LABELS.finishSelection : APP_LABELS.draw);
    this.element.setAttribute('icon-before', finishing ? 'check' : 'refresh-cw');
    setFlag(this.element, 'disabled', busy);
  }
}
