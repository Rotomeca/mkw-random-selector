import { h, setClass } from './dom';
import { sceneBackground } from './sceneStyle';
import type { RallyStopViewModel } from './viewModels';

/** Miniature d'une étape : la scène CSS en fond, la capture du circuit par-dessus quand elle se charge. */
export function createStopThumb(stop: RallyStopViewModel, className: string): HTMLElement {
  const thumb = h('span', {
    class: className,
    'aria-hidden': 'true',
    ...(stop.scene ? { style: `background: ${sceneBackground(stop.scene)}` } : {}),
  });
  if (stop.image !== null) {
    const shot = h('img', { class: 'mk-stop-shot', alt: '', loading: 'lazy', decoding: 'async' });
    shot.addEventListener('load', () => setClass(shot, 'is-loaded', shot.naturalWidth > 0));
    shot.addEventListener('error', () => setClass(shot, 'is-loaded', false));
    shot.src = `${import.meta.env.BASE_URL}${stop.image}`;
    thumb.append(shot);
  }
  return thumb;
}
