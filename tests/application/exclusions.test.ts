import { describe, expect, it } from 'vitest';
import { createInitialState, DEFAULT_SNAPSHOT, type AppState } from '../../src/application/AppState';
import { Store } from '../../src/application/Store';
import { createActions } from '../helpers';
import { makeCourses } from '../fixtures';

function setup(count = 3): ReturnType<typeof createActions> & { store: Store<AppState> } {
  const store = new Store<AppState>(createInitialState(DEFAULT_SNAPSHOT));
  return { store, ...createActions(store, makeCourses(count)) };
}

describe('exclusions', () => {
  it('exclut puis réintègre, avec vibration et message', () => {
    const { store, actions, haptics } = setup();
    actions.toggleExcluded('c0');
    expect(store.state.settings.excluded).toEqual(['c0']);
    expect(store.state.notice).toBe('excluded');
    expect(store.state.noticeDetail).toBe('c0');
    expect(haptics.calls).toEqual([15]);
    actions.toggleExcluded('c0');
    expect(store.state.settings.excluded).toEqual([]);
    expect(store.state.notice).toBe('reinstated');
  });

  it('refuse d’exclure le dernier circuit', () => {
    const { store, actions, haptics } = setup(2);
    actions.toggleExcluded('c0');
    actions.toggleExcluded('c1');
    expect(store.state.settings.excluded).toEqual(['c0']);
    expect(store.state.notice).toBe('lastCourse');
    expect(haptics.calls).toHaveLength(1);
  });

  it('ignore les exclusions pendant la roulette', () => {
    const { store, actions } = setup();
    store.patch({ roulette: { spinning: true, kind: 'course', hitId: 'c1' } });
    actions.toggleExcluded('c0');
    expect(store.state.settings.excluded).toEqual([]);
  });

  it('réintègre tout en une fois', () => {
    const { store, actions } = setup();
    actions.toggleExcluded('c0');
    actions.toggleExcluded('c1');
    actions.resetExclusions();
    expect(store.state.settings.excluded).toEqual([]);
    expect(store.state.notice).toBe('allReinstated');
  });

  it('le mode sélection ferme les réglages et revient aux circuits', () => {
    const { store, actions } = setup();
    actions.setView('history');
    actions.openSettings();
    actions.setSelecting(true);
    expect(store.state).toMatchObject({ selecting: true, settingsOpen: false, view: 'circuits' });
    actions.setView('history');
    expect(store.state.selecting).toBe(false);
  });

  it('conserve les exclusions après remise à zéro des compteurs', () => {
    const { store, actions } = setup();
    actions.toggleExcluded('c0');
    actions.resetCounters();
    expect(store.state.settings.excluded).toEqual(['c0']);
  });
});
