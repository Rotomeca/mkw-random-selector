import { describe, expect, it } from 'vitest';
import { createInitialState, DEFAULT_SNAPSHOT, type AppState } from '../../src/application/AppState';
import { DrawController } from '../../src/application/DrawController';
import { Store } from '../../src/application/Store';
import { DrawService } from '../../src/domain/DrawService';
import { StrategyRegistry } from '../../src/domain/strategies/StrategyRegistry';
import { createActions, FakeHaptics, FakeMotion, FakeScheduler } from '../helpers';
import { makeCourses, makeRallies, seededRandom } from '../fixtures';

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
  const { actions, sound } = createActions(store, courses);
  const random = seededRandom(11);
  const controller = new DrawController({
    store,
    courses,
    rallies: makeRallies(),
    drawService: new DrawService(StrategyRegistry.createDefault(), random),
    random,
    scheduler,
    haptics,
    sound,
    motion,
  });
  return { store, scheduler, haptics, sound, motion, controller, actions };
}

/** Fait avancer le temps jusqu'à la fin de la roulette, sans dépasser la validation du tirage. */
function finish(store: Store<AppState>, scheduler: FakeScheduler): void {
  for (let elapsed = 0; store.state.roulette.spinning && elapsed < 20_000; elapsed += 50) scheduler.advance(50);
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
    expect(store.state.settings).toEqual({ mode: 'least', remix: true, retro: false, excluded: [], sound: true, announce: true, shake: false, wakeLock: false });
  });

  it('joue un tic par étape, le son de roulette une fois et une seule arrivée', () => {
    const { scheduler, controller, sound } = setup();
    controller.draw();
    scheduler.advance(10_000);
    expect(sound.count('start:ok')).toBe(1);
    expect(sound.count('tick')).toBeGreaterThanOrEqual(16);
        expect(sound.count('arrival')).toBe(1);
    expect(sound.calls.at(-1)).toBe('arrival');
  });

  it('ne joue que l’arrivée avec prefers-reduced-motion', () => {
    const { controller, sound } = setup(true);
    controller.draw();
    expect(sound.count('tick')).toBe(0);
    expect(sound.count('start:ok')).toBe(0);
    expect(sound.count('arrival')).toBe(1);
  });

  it('ne joue aucun son quand l’option est coupée', () => {
    const { scheduler, controller, sound, actions } = setup();
    actions.setSoundEnabled(false);
    sound.calls.length = 0;
    controller.draw();
    scheduler.advance(10_000);
    expect(sound.calls).toEqual([]);
  });

  it('un clic de test accompagne l’activation des sons', () => {
    const { actions, sound, store } = setup();
    actions.setSoundEnabled(false);
    actions.setSoundEnabled(true);
    expect(store.state.settings.sound).toBe(true);
    expect(sound.calls).toContain('preview');
  });

  it('ouvre l’annonce après le tirage et la ferme seule au bout de 5 secondes', () => {
    const { store, scheduler, controller } = setup();
    controller.draw();
    finish(store, scheduler);
    expect(store.state.announcing).toBe(true);
    scheduler.advance(4_900);
    expect(store.state.announcing).toBe(true);
    scheduler.advance(200);
    expect(store.state.announcing).toBe(false);
  });

  it('un nouveau tirage ferme l’annonce en cours', () => {
    const { store, scheduler, controller } = setup();
    controller.draw();
    finish(store, scheduler);
    expect(store.state.announcing).toBe(true);
    controller.draw();
    expect(store.state.announcing).toBe(false);
  });

  it('n’ouvre pas l’annonce quand l’option est coupée', () => {
    const { store, scheduler, controller, actions } = setup();
    actions.setAnnounceEnabled(false);
    controller.draw();
    finish(store, scheduler);
    expect(store.state.announcing).toBe(false);
  });

  it('couper l’option ferme l’annonce ouverte, et la fermeture manuelle est immédiate', () => {
    const { store, scheduler, controller, actions } = setup();
    controller.draw();
    finish(store, scheduler);
    actions.closeAnnounce();
    expect(store.state.announcing).toBe(false);
    controller.draw();
    finish(store, scheduler);
    actions.setAnnounceEnabled(false);
    expect(store.state.announcing).toBe(false);
  });
});

describe('drawFromShake', () => {
  it('lance un tirage quand rien ne l’en empêche', () => {
    const { store, controller } = setup();
    controller.drawFromShake();
    expect(store.state.roulette.spinning).toBe(true);
  });

  it.each([
    ['les réglages sont ouverts', { settingsOpen: true }],
    ['une confirmation d’import est ouverte', { pendingImport: DEFAULT_SNAPSHOT }],
    ['la sélection d’exclusions est active', { selecting: true }],
    ['la roulette tourne', { roulette: { spinning: true, kind: 'course', hitId: 'c0' } }],
  ] as const)('est ignoré quand %s', (_label, patch) => {
    const { store, controller } = setup();
    store.patch(patch);
    const before = store.state;
    controller.drawFromShake();
    expect(store.state).toBe(before);
  });

  it('cale les étapes de la roulette sur la chronologie du son quand il en fournit une', () => {
    const { store, scheduler, controller, sound } = setup();
    sound.timeline = [100, 200, 300, 1000];
    controller.draw();
    scheduler.advance(150);
    expect(sound.count('tick')).toBe(1);
    scheduler.advance(850);
    expect(sound.count('tick')).toBe(4);
    expect(store.state.roulette.spinning).toBe(true);
    scheduler.advance(400);
    expect(store.state.roulette.spinning).toBe(false);
  });

  describe('mode Survie', () => {
    it('tire un rallye dans ses propres compteurs et affiche l’onglet Survie', () => {
      const { store, scheduler, controller } = setup();
      controller.drawRally();
      expect(store.state.roulette).toMatchObject({ spinning: true, kind: 'rally' });
      expect(store.state.view).toBe('survie');
      scheduler.advance(10_000);

      expect(store.state.roulette).toEqual({ spinning: false, kind: null, hitId: null });
      expect(store.state.rally.total).toBe(1);
      expect(store.state.rally.history[0]?.id).toBe(store.state.pickedRallyId);
      expect(store.state.lastKind).toBe('rally');
      expect(store.state.draw.total).toBe(0);
      expect(store.state.pickedId).toBeNull();
    });

    it('tirer un circuit depuis l’onglet Survie affiche l’onglet Circuits', () => {
      const { store, scheduler, controller, actions } = setup();
      actions.setView('survie');
      controller.draw();
      scheduler.advance(10_000);
      expect(store.state.view).toBe('circuits');
      expect(store.state.draw.total).toBe(1);
      expect(store.state.rally.total).toBe(0);
      expect(store.state.lastKind).toBe('course');
    });

    it('la secousse tire un rallye dans l’onglet Survie, un circuit ailleurs', () => {
      const { store, scheduler, controller, actions } = setup(true);
      actions.setView('survie');
      controller.drawFromShake();
      expect(store.state.rally.total).toBe(1);
      expect(store.state.draw.total).toBe(0);
      scheduler.advance(10_000);

      actions.setView('history');
      controller.drawFromShake();
      expect(store.state.draw.total).toBe(1);
      expect(store.state.rally.total).toBe(1);
    });

    it('signale la fin d’un cycle « Sans doublon » des rallyes avec son propre message', () => {
      const { store, controller, actions } = setup(true);
      actions.setMode('unique');
      for (let index = 0; index < 14; index++) controller.drawRally();
      expect(new Set(store.state.rally.history.map((entry) => entry.id)).size).toBe(14);
      expect(store.state.notice).toBeNull();
      controller.drawRally();
      expect(store.state.notice).toBe('newRallyCycle');
    });

    it('ferme l’annonce d’un rallye après 6 s', () => {
      const { store, scheduler, controller } = setup(true);
      controller.drawRally();
      expect(store.state.announcing).toBe(true);
      scheduler.advance(5999);
      expect(store.state.announcing).toBe(true);
      scheduler.advance(2);
      expect(store.state.announcing).toBe(false);
    });

    it('la remise à zéro vide aussi les rallyes', () => {
      const { store, controller, actions } = setup(true);
      controller.draw();
      controller.drawRally();
      actions.resetCounters();
      expect(store.state.draw.total).toBe(0);
      expect(store.state.rally.total).toBe(0);
      expect(store.state.pickedRallyId).toBeNull();
    });
  });
});
