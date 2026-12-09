import { describe, expect, it } from 'vitest';
import { buildRoulette } from '../../src/domain/RouletteSequence';
import { makeCourses, seededRandom } from '../fixtures';

const pool = makeCourses(10);

describe('buildRoulette', () => {
  it('construit 16 à 22 étapes et finit sur la cible', () => {
    for (let seed = 0; seed < 50; seed++) {
      const target = pool[seed % pool.length];
      if (!target) throw new Error('fixture');
      const steps = buildRoulette({ candidates: pool, pool, target, random: seededRandom(seed) });
      expect(steps.length).toBeGreaterThanOrEqual(16);
      expect(steps.length).toBeLessThanOrEqual(22);
      expect(steps.at(-1)?.courseId).toBe(target.id);
    }
  });

  it('ne montre jamais deux fois le même circuit à la suite', () => {
    for (let seed = 0; seed < 50; seed++) {
      const target = pool[3];
      if (!target) throw new Error('fixture');
      const ids = buildRoulette({ candidates: pool, pool, target, random: seededRandom(seed) }).map((s) => s.courseId);
      ids.slice(1).forEach((id, index) => expect(id).not.toBe(ids[index]));
    }
  });

  it("n'utilise que les candidats, et le pool entier s'il n'y en a qu'un", () => {
    const target = pool[2];
    if (!target) throw new Error('fixture');
    const single = buildRoulette({ candidates: [target], pool, target, random: seededRandom(7) });
    expect(new Set(single.map((s) => s.courseId)).size).toBeGreaterThan(1);

    const subset = pool.slice(0, 3);
    const some = buildRoulette({ candidates: subset, pool, target: subset[0] ?? target, random: seededRandom(9) });
    const allowed = new Set(subset.map((c) => c.id));
    some.forEach((step) => expect(allowed.has(step.courseId)).toBe(true));
  });

  it('ralentit : les écarts entre étapes augmentent, durée proche de 2,5 s', () => {
    const target = pool[0];
    if (!target) throw new Error('fixture');
    const steps = buildRoulette({ candidates: pool, pool, target, random: seededRandom(3) });
    const gaps = steps.slice(1).map((step, index) => step.atMs - (steps[index]?.atMs ?? 0));
    gaps.slice(1).forEach((gap, index) => expect(gap).toBeGreaterThanOrEqual(gaps[index] ?? 0));
    const total = steps.at(-1)?.atMs ?? 0;
    expect(total).toBeGreaterThan(2000);
    expect(total).toBeLessThan(3200);
  });

  it('vibre seulement après la moitié de la roulette', () => {
    const target = pool[0];
    if (!target) throw new Error('fixture');
    const steps = buildRoulette({ candidates: pool, pool, target, random: seededRandom(5) });
    expect(steps[0]?.vibrates).toBe(false);
    expect(steps.at(-1)?.vibrates).toBe(true);
    const firstVibration = steps.findIndex((s) => s.vibrates);
    expect(steps.slice(firstVibration).every((s) => s.vibrates)).toBe(true);
    expect(firstVibration / (steps.length - 1)).toBeGreaterThan(0.55);
  });
});

describe('roulette calée sur une chronologie', () => {
  const pool = makeCourses(6);
  const target = pool[2];
  const timeline = [100, 200, 300, 600, 900, 1500];

  it('suit exactement les instants imposés et finit sur la cible', () => {
    if (!target) throw new Error('fixture');
    const steps = buildRoulette({ candidates: pool, pool, target, random: seededRandom(3), timeline });
    expect(steps.map((step) => step.atMs)).toEqual(timeline);
    expect(steps.at(-1)?.courseId).toBe(target.id);
  });

  it('ne répète jamais deux fois le même circuit de suite', () => {
    if (!target) throw new Error('fixture');
    const steps = buildRoulette({ candidates: pool, pool, target, random: seededRandom(5), timeline });
    steps.slice(1).forEach((step, index) => expect(step.courseId).not.toBe(steps[index]?.courseId));
  });
});
