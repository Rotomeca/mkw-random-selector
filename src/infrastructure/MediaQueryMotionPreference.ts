import type { MotionPreference } from '../application/ports';

export class MediaQueryMotionPreference implements MotionPreference {
  prefersReducedMotion(): boolean {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  }
}
