import { describe, expect, it } from 'vitest';
import { accelerationMagnitude, isShake } from '../../src/domain/isShake';

describe('isShake', () => {
  it('ne déclenche pas sans mesure précédente', () => {
    expect(isShake(null, 40, null, 1000)).toBe(false);
  });

  it('exige une variation d’au moins 18 m/s²', () => {
    expect(isShake(10, 27.9, null, 1000)).toBe(false);
    expect(isShake(10, 28, null, 1000)).toBe(true);
    expect(isShake(30, 11, null, 1000)).toBe(true);
  });

  it('attend 1 500 ms entre deux déclenchements', () => {
    expect(isShake(10, 40, 1000, 2499)).toBe(false);
    expect(isShake(10, 40, 1000, 2500)).toBe(true);
  });

  it('calcule la norme de l’accélération', () => {
    expect(accelerationMagnitude(3, 4, 12)).toBe(13);
  });
});
