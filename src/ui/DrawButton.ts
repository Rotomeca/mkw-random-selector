import type { AppActions } from '../application/AppActions';
import type { DrawKind } from '../application/AppState';
import type { DrawController } from '../application/DrawController';
import { h, setFlag, setText } from './dom';
import { APP_LABELS } from './Labels';
import type { View } from './View';

export interface DrawButtonModel {
  readonly busy: boolean;
  /** Le bouton termine la sélection des circuits exclus au lieu de lancer un tirage. */
  readonly finishing: boolean;
  /** Ce que le bouton tire : un circuit ou un rallye. */
  readonly kind: DrawKind;
}

export class DrawButton implements View<DrawButtonModel> {
  readonly element = h('rds-primary-button', { size: 'lg', 'icon-before': 'refresh-cw' }, APP_LABELS.draw);
  private finishing = false;
  private kind: DrawKind = 'course';

  constructor(controller: DrawController, actions: AppActions) {
    this.element.addEventListener('click', () => {
      if (this.finishing) actions.setSelecting(false);
      else if (this.kind === 'rally') controller.drawRally();
      else controller.draw();
    });
  }

  render({ busy, finishing, kind }: DrawButtonModel): void {
    this.finishing = finishing;
    this.kind = kind;
    const label = finishing ? APP_LABELS.finishSelection : kind === 'rally' ? APP_LABELS.drawRally : APP_LABELS.draw;
    setText(this.element, label);
    this.element.setAttribute('icon-before', finishing ? 'check' : 'refresh-cw');
    setFlag(this.element, 'disabled', busy);
  }
}
