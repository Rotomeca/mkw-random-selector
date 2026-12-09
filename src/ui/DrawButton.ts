import type { DrawController } from '../application/DrawController';
import { h, setFlag } from './dom';
import { APP_LABELS } from './Labels';
import type { View } from './View';

export interface DrawButtonModel {
  readonly busy: boolean;
}

export class DrawButton implements View<DrawButtonModel> {
  readonly element = h('rds-primary-button', { size: 'lg', 'icon-before': 'refresh-cw' }, APP_LABELS.draw);

  constructor(controller: DrawController) {
    this.element.addEventListener('click', () => controller.draw());
  }

  render({ busy }: DrawButtonModel): void {
    setFlag(this.element, 'disabled', busy);
  }
}
