import { describe, expect, it } from 'vitest';
import { EMPTY_DRAW_STATE, type DrawState } from '../../src/domain/DrawState';
import { DrawService } from '../../src/domain/DrawService';
import { StrategyRegistry } from '../../src/domain/strategies/StrategyRegistry';
import { makeCourses, seededRandom } from '../fixtures';

const registry = StrategyRegistry.createDefault();

function service(random = seededRandom(1)): DrawService {
  return new DrawService(registry, random);
}

describe('PureStrategy', () => {
  it('prend tout le pool comme candidats', () => {
    const pool = makeCourses(5);
    const { list, startsNewCycle } = registry.get('pure').candidates(pool, EMPTY_DRAW_STATE);
    expect(list).toEqual(pool);
    expect(startsNewCycle).toBe(false);
  });
});

describe('UniqueStrategy', () => {
  it('donne N circuits distincts sur N tirages, puis signale un nouveau cycle', () => {
    const pool = makeCourses(6);
    const drawService = service();
    let state: DrawState = EMPTY_DRAW_STATE;
    const drawn: string[] = [];

    for (let i = 0; i < pool.length; i++) {
      const plan = drawService.plan(pool, state, 'unique');
      expect(plan.startsNewCycle).toBe(false);
      drawn.push(plan.target.id);
      state = drawService.commit(state, plan, 'unique');
    }
    expect(new Set(drawn).size).toBe(pool.length);

    const next = drawService.plan(pool, state, 'unique');
    expect(next.startsNewCycle).toBe(true);
    expect(next.candidates).toEqual(pool);

    state = drawService.commit(state, next, 'unique');
    expect(state.used).toEqual([next.target.id]);
  });

  it('conserve `used` quand le pool change en cours de cycle', () => {
    const base = makeCourses(3);
    const extra = makeCourses(2, 'retro', 'r');
    const drawService = service();
    let state: DrawState = EMPTY_DRAW_STATE;
    const first = drawService.plan(base, state, 'unique');
    state = drawService.commit(state, first, 'unique');

    const widened = drawService.plan([...base, ...extra], state, 'unique');
    expect(state.used).toEqual([first.target.id]);
    expect(widened.candidates.map((c) => c.id)).not.toContain(first.target.id);
    expect(widened.candidates).toHaveLength(base.length + extra.length - 1);
    expect(widened.startsNewCycle).toBe(false);
  });

  it('ne compte pas les circuits retirés du pool comme tirés', () => {
    const pool = makeCourses(3);
    const state: DrawState = { ...EMPTY_DRAW_STATE, used: ['absent', pool[0]?.id ?? ''] };
    const { list } = registry.get('unique').candidates(pool, state);
    expect(list.map((c) => c.id)).toEqual(['c1', 'c2']);
  });
});

describe('LeastDrawnStrategy', () => {
  it('ne garde que les circuits au compteur minimal', () => {
    const pool = makeCourses(4);
    const state: DrawState = { ...EMPTY_DRAW_STATE, counts: { c0: 2, c1: 1, c2: 1, c3: 3 } };
    const { list } = registry.get('least').candidates(pool, state);
    expect(list.map((c) => c.id)).toEqual(['c1', 'c2']);
  });

  it("garde tous les circuits en cas d'égalité (compteurs absents = 0)", () => {
    const pool = makeCourses(4);
    const { list } = registry.get('least').candidates(pool, EMPTY_DRAW_STATE);
    expect(list).toEqual(pool);
  });

  it('tire toujours un circuit au compteur minimal', () => {
    const pool = makeCourses(5);
    const drawService = service(seededRandom(42));
    let state: DrawState = EMPTY_DRAW_STATE;
    for (let i = 0; i < 40; i++) {
      const min = Math.min(...pool.map((c) => state.counts[c.id] ?? 0));
      const plan = drawService.plan(pool, state, 'least');
      expect(state.counts[plan.target.id] ?? 0).toBe(min);
      state = drawService.commit(state, plan, 'least');
    }
  });
});

describe('DrawService', () => {
  it.each([0, 0.999999])('reste dans les candidats pour un aléa de %s', (value) => {
    const pool = makeCourses(7);
    for (const mode of ['pure', 'unique', 'least'] as const) {
      const plan = service(() => value).plan(pool, EMPTY_DRAW_STATE, mode);
      expect(plan.candidates).toContain(plan.target);
    }
  });

  it('met à jour compteurs, total et historique après un tirage', () => {
    const pool = makeCourses(3);
    const drawService = service();
    const plan = drawService.plan(pool, EMPTY_DRAW_STATE, 'pure');
    const state = drawService.commit(EMPTY_DRAW_STATE, plan, 'pure');
    expect(state.counts[plan.target.id]).toBe(1);
    expect(state.total).toBe(1);
    expect(state.history).toEqual([{ id: plan.target.id, num: 1 }]);
    expect(state.used).toEqual([]);
  });

  it("alimente `used` uniquement en mode « sans doublon »", () => {
    const pool = makeCourses(3);
    const drawService = service();
    const plan = drawService.plan(pool, EMPTY_DRAW_STATE, 'least');
    expect(drawService.commit(EMPTY_DRAW_STATE, plan, 'least').used).toEqual([]);
  });

  it("limite l'historique à 30 entrées, la plus récente en tête", () => {
    const pool = makeCourses(4);
    const drawService = service();
    let state: DrawState = EMPTY_DRAW_STATE;
    for (let i = 0; i < 35; i++) {
      state = drawService.commit(state, drawService.plan(pool, state, 'pure'), 'pure');
    }
    expect(state.history).toHaveLength(30);
    expect(state.history[0]?.num).toBe(35);
    expect(state.total).toBe(35);
  });
});

describe('exclusion en cours de cycle', () => {
  it('« sans doublon » conserve used et ne tire que dans le pool restant', () => {
    const courses = makeCourses(4);
    const drawService = service();
    let state: DrawState = EMPTY_DRAW_STATE;
    const first = drawService.plan(courses, state, 'unique');
    state = drawService.commit(state, first, 'unique');

    const pool = courses.filter((course) => course.id !== 'c3');
    const next = drawService.plan(pool, state, 'unique');
    expect(state.used).toEqual([first.target.id]);
    expect(pool).toContain(next.target);
    expect(next.target.id).not.toBe(first.target.id);
  });
});
