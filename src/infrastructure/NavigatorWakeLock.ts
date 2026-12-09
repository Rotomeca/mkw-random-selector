import type { ScreenWakeLock, WakeLockResult } from '../application/ports';

/** Garde l'écran allumé avec `navigator.wakeLock` (le navigateur le relâche en passant en arrière-plan). */
export class NavigatorWakeLock implements ScreenWakeLock {
  private sentinel: WakeLockSentinel | null = null;

  async acquire(): Promise<WakeLockResult> {
    if (!('wakeLock' in navigator)) return 'unsupported';
    if (this.sentinel && !this.sentinel.released) return 'acquired';
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      sentinel.addEventListener('release', () => {
        if (this.sentinel === sentinel) this.sentinel = null;
      });
      this.sentinel = sentinel;
      return 'acquired';
    } catch {
      return 'failed';
    }
  }

  release(): void {
    const sentinel = this.sentinel;
    this.sentinel = null;
    void sentinel?.release().catch(() => undefined);
  }
}
