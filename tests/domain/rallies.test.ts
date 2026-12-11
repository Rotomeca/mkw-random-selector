import { describe, expect, it } from 'vitest';
import coursesFile from '../../data/courses.json';
import ralliesFile from '../../data/rallies.json';
import { parseCourses, parseLatestUpdate } from '../../src/domain/CourseParser';
import { EMPTY_DRAW_STATE } from '../../src/domain/DrawState';
import { DrawService } from '../../src/domain/DrawService';
import { isNew } from '../../src/domain/isNew';
import { RallyCatalog } from '../../src/domain/RallyCatalog';
import { EMPTY_RALLY_DRAW_STATE, RALLY_HISTORY_LIMIT, type RallyDrawState } from '../../src/domain/RallyDrawState';
import { parseRallies } from '../../src/domain/RallyParser';
import { buildRoulette, RALLY_ROULETTE } from '../../src/domain/RouletteSequence';
import { StrategyRegistry } from '../../src/domain/strategies/StrategyRegistry';
import { makeCourses, makeRally, makeRallies, seededRandom } from '../fixtures';

const courseIds = ['a', 'b', 'c', 'd', 'e', 'f'];
const valid = { id: 'turbo', name: 'Rallye Turbo', addedIn: '1.0.0', stops: courseIds };

function parse(entries: unknown[]): { rallies: ReturnType<typeof parseRallies>; reasons: string[] } {
  const reasons: string[] = [];
  const rallies = parseRallies({ rallies: entries }, courseIds, (_index, reason) => reasons.push(reason));
  return { rallies, reasons };
}

describe('parseRallies', () => {
  it('accepte un rallye de six circuits connus', () => {
    expect(parse([valid])).toEqual({ rallies: [valid], reasons: [] });
  });

  it.each([
    ['moins de six étapes', { ...valid, stops: courseIds.slice(0, 5) }],
    ['plus de six étapes', { ...valid, stops: [...courseIds, 'a'] }],
    ['un circuit inconnu', { ...valid, stops: ['a', 'b', 'c', 'd', 'e', 'zzz'] }],
    ['un nom manquant', { ...valid, name: '' }],
    ['une version manquante', { id: 'x', name: 'X', stops: courseIds }],
    ['une entrée non objet', 42],
  ])('ignore et signale une entrée invalide : %s', (_label, entry) => {
    const { rallies, reasons } = parse([entry, valid]);
    expect(rallies).toEqual([valid]);
    expect(reasons).toHaveLength(1);
  });

  it('ignore un id en double et un fichier sans tableau', () => {
    expect(parse([valid, valid]).rallies).toHaveLength(1);
    const reasons: string[] = [];
    expect(parseRallies({}, courseIds, (_i, reason) => reasons.push(reason))).toEqual([]);
    expect(reasons).toHaveLength(1);
  });

  it('valide data/rallies.json contre data/courses.json : 14 rallyes, tous complets', () => {
    const courses = parseCourses(coursesFile, () => undefined);
    const problems: string[] = [];
    const rallies = parseRallies(ralliesFile, courses.map((course) => course.id), (_i, reason) => problems.push(reason));
    expect(problems).toEqual([]);
    expect(rallies).toHaveLength(14);
    expect(parseLatestUpdate(ralliesFile)).toBe('1.9.0');
    expect(rallies.filter((rally) => rally.addedIn === '1.9.0').map((rally) => rally.id)).toEqual(['plume', 'maneki']);
  });
});

describe('RallyCatalog', () => {
  it('retrouve un rallye par son id', () => {
    const catalog = new RallyCatalog(makeRallies(3), '1.9.0');
    expect(catalog.find('r1')?.name).toBe('Rallye r1');
    expect(catalog.find('inconnu')).toBeUndefined();
    expect(catalog.find(null)).toBeUndefined();
  });
});

describe('tirage de rallyes', () => {
  const rallies = makeRallies();
  const service = (seed = 1): DrawService => new DrawService(StrategyRegistry.createDefault(), seededRandom(seed));

  it('« sans doublon » : 14 rallyes distincts, puis un nouveau cycle', () => {
    const drawService = service();
    let state: RallyDrawState = EMPTY_RALLY_DRAW_STATE;
    const drawn: string[] = [];
    for (let index = 0; index < rallies.length; index++) {
      const plan = drawService.plan(rallies, state, 'unique');
      expect(plan.startsNewCycle).toBe(false);
      drawn.push(plan.target.id);
      state = drawService.commitRally(state, plan, 'unique');
    }
    expect(new Set(drawn).size).toBe(14);

    const next = drawService.plan(rallies, state, 'unique');
    expect(next.startsNewCycle).toBe(true);
    expect(next.candidates).toHaveLength(14);
    state = drawService.commitRally(state, next, 'unique');
    expect(state.used).toEqual([next.target.id]);
    expect(state.total).toBe(15);
  });

  it('« moins tirés » : ne tire que parmi les rallyes au compteur minimal', () => {
    const counts = Object.fromEntries(rallies.map((rally) => [rally.id, 3]));
    counts['r4'] = 1;
    counts['r9'] = 1;
    const plan = service().plan(rallies, { ...EMPTY_RALLY_DRAW_STATE, counts }, 'least');
    expect(plan.candidates.map((rally) => rally.id)).toEqual(['r4', 'r9']);
  });

  it('les compteurs des rallyes et ceux des circuits sont indépendants', () => {
    const drawService = service();
    const rallyPlan = drawService.plan(rallies, EMPTY_RALLY_DRAW_STATE, 'pure');
    const rallyState = drawService.commitRally(EMPTY_RALLY_DRAW_STATE, rallyPlan, 'pure');
    expect(rallyState.counts[rallyPlan.target.id]).toBe(1);
    expect(EMPTY_DRAW_STATE.total).toBe(0);

    const courses = makeCourses(5);
    const coursePlan = drawService.plan(courses, EMPTY_DRAW_STATE, 'pure');
    const courseState = drawService.commit(EMPTY_DRAW_STATE, coursePlan, 'pure');
    expect(courseState.total).toBe(1);
    expect(rallyState.total).toBe(1);
    expect(Object.keys(courseState.counts)).not.toContain(rallyPlan.target.id);
  });

  it('garde 20 entrées d’historique au maximum, la plus récente en tête', () => {
    const drawService = service();
    let state: RallyDrawState = EMPTY_RALLY_DRAW_STATE;
    for (let index = 0; index < 25; index++) {
      state = drawService.commitRally(state, drawService.plan(rallies, state, 'pure'), 'pure');
    }
    expect(state.history).toHaveLength(RALLY_HISTORY_LIMIT);
    expect(state.history[0]?.num).toBe(25);
    expect(state.total).toBe(25);
  });
});

describe('isNew pour un rallye', () => {
  const fresh = makeRally('plume', '1.9.0');
  const older = makeRally('turbo', '1.0.0');

  it('est vrai tant qu’un rallye de la dernière mise à jour n’a pas été tiré', () => {
    expect(isNew(fresh, {}, '1.9.0')).toBe(true);
    expect(isNew(fresh, { plume: 1 }, '1.9.0')).toBe(false);
  });

  it('ne l’est jamais pour un rallye plus ancien', () => {
    expect(isNew(older, {}, '1.9.0')).toBe(false);
  });
});

describe('roulette des rallyes', () => {
  const rallies = makeRallies();

  it('fait 14 à 19 étapes, finit sur la cible et ralentit', () => {
    for (let seed = 0; seed < 40; seed++) {
      const target = rallies[seed % rallies.length];
      if (!target) throw new Error('fixture');
      const steps = buildRoulette({ candidates: rallies, pool: rallies, target, random: seededRandom(seed), profile: RALLY_ROULETTE });
      expect(steps.length).toBeGreaterThanOrEqual(14);
      expect(steps.length).toBeLessThanOrEqual(19);
      expect(steps.at(-1)?.itemId).toBe(target.id);
      const gaps = steps.slice(1).map((step, index) => step.atMs - (steps[index]?.atMs ?? 0));
      gaps.slice(1).forEach((gap, index) => expect(gap).toBeGreaterThanOrEqual(gaps[index] ?? 0));
      steps.slice(1).forEach((step, index) => expect(step.itemId).not.toBe(steps[index]?.itemId));
    }
  });
});
