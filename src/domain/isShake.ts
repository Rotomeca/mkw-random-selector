/** Variation minimale de la norme de l'accélération (m/s²) entre deux mesures pour parler de secousse. */
export const SHAKE_THRESHOLD = 18;
/** Délai minimal entre deux secousses prises en compte (ms). */
export const SHAKE_COOLDOWN_MS = 1500;

/** Norme de l'accélération (gravité comprise). */
export function accelerationMagnitude(x: number, y: number, z: number): number {
  return Math.sqrt(x * x + y * y + z * z);
}

/**
 * Une secousse : la norme varie d'au moins `SHAKE_THRESHOLD` entre deux mesures, et la secousse
 * précédente date d'au moins `SHAKE_COOLDOWN_MS`. Sans mesure précédente, rien à comparer.
 */
export function isShake(
  previous: number | null,
  current: number,
  lastShakeAt: number | null,
  now: number,
): boolean {
  if (previous === null) return false;
  if (Math.abs(current - previous) < SHAKE_THRESHOLD) return false;
  return lastShakeAt === null || now - lastShakeAt >= SHAKE_COOLDOWN_MS;
}
