import { h, setFlag, setText } from './dom';
import type { View } from './View';

/** Message temporaire annoncé aux lecteurs d'écran (`role="status"`). */
export class Notice implements View<string | null> {
  readonly element = h('div', { class: 'helper mk-notice', role: 'status', hidden: true });

  render(message: string | null): void {
    setText(this.element, message ?? '');
    setFlag(this.element, 'hidden', message === null);
  }
}
