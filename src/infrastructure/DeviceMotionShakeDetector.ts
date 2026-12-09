import type { ShakeDetector, ShakePermission } from '../application/ports';
import { accelerationMagnitude, isShake } from '../domain/isShake';

/** `DeviceMotionEvent.requestPermission` n'existe que sur iOS : absent des types DOM. */
type PermissionRequester = () => Promise<'granted' | 'denied'>;

function permissionRequester(): PermissionRequester | null {
  if (typeof DeviceMotionEvent === 'undefined') return null;
  const requester = (DeviceMotionEvent as unknown as { requestPermission?: PermissionRequester }).requestPermission;
  return typeof requester === 'function' ? requester.bind(DeviceMotionEvent) : null;
}

/** Secousses détectées avec l'événement `devicemotion` (voir `isShake` pour le seuil et le délai). */
export class DeviceMotionShakeDetector implements ShakeDetector {
  private listener: ((event: DeviceMotionEvent) => void) | null = null;

  /** Pas de `async` avant la demande de permission : elle doit partir dans le geste de l'utilisateur. */
  start(onShake: () => void, askPermission: boolean): Promise<ShakePermission> {
    if (typeof DeviceMotionEvent === 'undefined') return Promise.resolve('unsupported');
    const request = askPermission ? permissionRequester() : null;
    if (!request) {
      this.attach(onShake);
      return Promise.resolve('granted');
    }
    return request().then(
      (answer) => {
        if (answer !== 'granted') return 'denied';
        this.attach(onShake);
        return 'granted';
      },
      () => 'denied',
    );
  }

  stop(): void {
    if (this.listener) window.removeEventListener('devicemotion', this.listener);
    this.listener = null;
  }

  private attach(onShake: () => void): void {
    this.stop();
    let previous: number | null = null;
    let lastShakeAt: number | null = null;
    this.listener = (event) => {
      const acceleration = event.accelerationIncludingGravity;
      if (!acceleration || acceleration.x === null || acceleration.y === null || acceleration.z === null) return;
      const current = accelerationMagnitude(acceleration.x, acceleration.y, acceleration.z);
      const now = Date.now();
      if (isShake(previous, current, lastShakeAt, now)) {
        lastShakeAt = now;
        onShake();
      }
      previous = current;
    };
    window.addEventListener('devicemotion', this.listener);
  }
}
