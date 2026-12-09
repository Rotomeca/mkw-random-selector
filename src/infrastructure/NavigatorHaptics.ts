import type { Haptics } from '../application/ports';

export class NavigatorHaptics implements Haptics {
  vibrate(pattern: number | readonly number[]): void {
    try {
      if (typeof navigator.vibrate === 'function') {
        navigator.vibrate(typeof pattern === 'number' ? pattern : [...pattern]);
      }
    } catch {
      // Vibration non supportée ou refusée : sans conséquence.
    }
  }
}
