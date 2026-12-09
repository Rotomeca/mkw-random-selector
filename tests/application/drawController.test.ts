import { describe, expect, it } from 'vitest';
import { createInitialState, DEFAULT_SNAPSHOT, type AppState } from '../../src/application/AppState';
import { DrawController } from '../../src/application/DrawController';
import { Store } from '../../src/application/Store';
import { DrawService } from '../../src/domain/DrawService';
import { StrategyRegistry } from '../../src/domain/strategies/StrategyRegistry';
import { createActions, FakeHaptics, FakeMotion, FakeScheduler } from '../helpers';
import { makeCourses, seededRandom } from '../fixtures';

function setup(reduced = false): ReturnType<typeof createSetup> {
  return createSetup(reduced);
}

// eslint-disable-next-line @typescript-eslint/explicit-function-return-type
function createSetup(reduced: boolean) {
  const courses = makeCourses(5);
  const store = new Store<AppState>(createInitialState(DEFAULT_SNAPSHOT));
  const scheduler = new FakeScheduler();
  const haptics = new FakeHaptics();
  const motion = new FakeMotion(reduced);
  const random = seededRandom(11);
  const controller = new DrawController({
    store,
    courses,
    drawService: new DrawService(StrategyRegistry.createDefault(), random, [{ id: 'no-items', label: 'Sans objets' }]),
    random,
    scheduler,
    haptics,
    motion,
  });
  return { store, scheduler, haptics, motion, controller, actions: createActions(store, courses).actions };
}

describe('DrawController', () => {
  it('lance la roulette, puis valide le tirage après la dernière étape', () => {
    const { store, scheduler, controller, haptics } = setup();
    controller.draw();
    expect(store.state.roulette.spinning).toBe(true);
    expect(store.state.draw.total).toBe(0);

    scheduler.advance(1500);
    expect(store.state.roulette.spinning).toBe(true);

    scheduler.advance(3000);
    expect(store.state.roulette.spinning).toBe(false);
    expect(store.state.draw.total).toBe(1);
    expect(store.state.pickedId).not.toBeNull();
    expect(store.state.draw.history[0]?.id).toBe(store.state.pickedId);
    expect(haptics.calls.at(-1)).toEqual([20, 40, 60]);
  });

  it('ignore un second tirage pendant la roulette', () => {
    const { store, scheduler, controller } = setup();
    controller.draw();
    controller.draw();
    scheduler.advance(10_000);
    expect(store.state.draw.total).toBe(1);
  });

  it("s'arrête sur la cible annoncée en dernière étape", () => {
    const { store, scheduler, controller } = setup();
    controller.draw();
    let lastHit: string | null = null;
    store.subscribe((state) => {
      if (state.roulette.hitId) lastHit = state.roulette.hitId;
    });
    scheduler.advance(10_000);
    expect(lastHit).toBe(store.state.pickedId);
  });

  it('affiche le résultat directement, sans roulette ni vibration, si les animations sont réduites', () => {
    const { store, controller, haptics } = setup(true);
    controller.draw();
    expect(store.state.roulette.spinning).toBe(false);
    expect(store.state.draw.total).toBe(1);
    expect(haptics.calls).toEqual([]);
  });

  it('désactive la remise à zéro pendant la roulette', () => {
    const { store, scheduler, controller, actions } = setup();
    controller.draw();
    actions.resetCounters();
    scheduler.advance(10_000);
    expect(store.state.draw.total).toBe(1);
    actions.resetCounters();
    expect(store.state.draw.total).toBe(0);
    expect(store.state.pickedId).toBeNull();
  });

  it('signale un nouveau cycle 4 s puis efface le message', () => {
    const { store, scheduler, controller, actions } = setup(true);
    actions.setMode('unique');
    for (let i = 0; i < 5; i++) controller.draw();
    expect(store.state.notice).toBeNull();
    controller.draw();
    expect(store.state.notice).toBe('newCycle');
    scheduler.advance(3999);
    expect(store.state.notice).toBe('newCycle');
    scheduler.advance(2);
    expect(store.state.notice).toBeNull();
  });

  it('conserve mode et interrupteurs à la remise à zéro', () => {
    const { store, controller, actions } = setup(true);
    actions.setMode('least');
    actions.setCategoryEnabled('retro', false);
    controller.draw();
    actions.resetCounters();
    expect(store.state.settings).toEqual({ mode: 'least', remix: true, retro: false, excluded: [], challenges: false });
  });

  it('associe un défi au tirage quand l’option est active, et le garde dans l’historique', () => {
    const { store, scheduler, controller, actions } = setup(true);
    actions.setChallengesEnabled(true);
    controller.draw();
    scheduler.advance(10_000);
    expect(store.state.pickedChallengeId).toBe('no-items');
    expect(store.state.draw.history[0]?.challengeId).toBe('no-items');
  });

  it('ne tire aucun défi quand l’option est coupée', () => {
    const { store, scheduler, controller } = setup(true);
    controller.draw();
    scheduler.advance(10_000);
    expect(store.state.pickedChallengeId).toBeNull();
    expect(store.state.draw.history[0]?.challengeId).toBeUndefined();
  });
});
