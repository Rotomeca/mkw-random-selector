import { describe, expect, it } from 'vitest';
import { createInitialState, DEFAULT_SNAPSHOT, type AppState } from '../../src/application/AppState';
import { Store } from '../../src/application/Store';
import { wantsStartupDraw } from '../../src/application/startupAction';
import { createActions } from '../helpers';

function setup(): ReturnType<typeof createActions> & { store: Store<AppState> } {
  const store = new Store<AppState>(createInitialState(DEFAULT_SNAPSHOT));
  return { store, ...createActions(store) };
}

const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 0));

describe('secouer pour tirer', () => {
  it('demande la permission dans le même appel synchrone que le geste', () => {
    const { actions, shake, store } = setup();
    actions.setShakeEnabled(true);
    expect(shake.starts).toEqual([{ askPermission: true }]);
    expect(store.state.settings.shake).toBe(true);
  });

  it('remet l’interrupteur à faux avec un message si l’accès est refusé', async () => {
    const { actions, shake, store } = setup();
    shake.permission = 'denied';
    actions.setShakeEnabled(true);
    await settle();
    expect(store.state.settings.shake).toBe(false);
    expect(store.state.notice).toBe('shakeDenied');
  });

  it('signale un appareil sans capteur', async () => {
    const { actions, shake, store } = setup();
    shake.permission = 'unsupported';
    actions.setShakeEnabled(true);
    await settle();
    expect(store.state.settings.shake).toBe(false);
    expect(store.state.notice).toBe('shakeUnsupported');
  });

  it('transmet les secousses et s’arrête quand on coupe l’option', () => {
    const { actions, shake, onShake, store } = setup();
    actions.setShakeEnabled(true);
    shake.shake();
    expect(onShake.count).toBe(1);
    actions.setShakeEnabled(false);
    shake.shake();
    expect(onShake.count).toBe(1);
    expect(store.state.settings.shake).toBe(false);
  });

  it('se réattache au rechargement sans redemander la permission', () => {
    const store = new Store<AppState>(
      createInitialState({ ...DEFAULT_SNAPSHOT, settings: { ...DEFAULT_SNAPSHOT.settings, shake: true } }),
    );
    const { actions, shake } = createActions(store);
    actions.restoreDeviceFeatures();
    expect(shake.starts).toEqual([{ askPermission: false }]);
  });
});

describe('écran allumé', () => {
  it('garde l’écran allumé et le dit', async () => {
    const { actions, wakeLock, store } = setup();
    await actions.setWakeLockEnabled(true);
    expect(wakeLock.acquired).toBe(1);
    expect(store.state.settings.wakeLock).toBe(true);
    expect(store.state.notice).toBe('wakeLockOn');
  });

  it.each([
    ['unsupported', 'wakeLockUnsupported'],
    ['failed', 'wakeLockFailed'],
  ] as const)('remet l’interrupteur à faux quand la demande donne « %s »', async (result, notice) => {
    const { actions, wakeLock, store } = setup();
    wakeLock.result = result;
    await actions.setWakeLockEnabled(true);
    expect(store.state.settings.wakeLock).toBe(false);
    expect(store.state.notice).toBe(notice);
  });

  it('relâche le verrou quand on coupe l’option, et le redemande au retour au premier plan', async () => {
    const { actions, wakeLock } = setup();
    await actions.setWakeLockEnabled(true);
    actions.resumeWakeLock();
    expect(wakeLock.acquired).toBe(2);
    await actions.setWakeLockEnabled(false);
    expect(wakeLock.released).toBe(1);
    actions.resumeWakeLock();
    expect(wakeLock.acquired).toBe(2);
  });
});

describe('raccourci d’icône', () => {
  it.each([
    ['?action=tirer', '', true],
    ['', '#tirer', true],
    ['?action=autre', '', false],
    ['', '', false],
  ])('adresse %s %s', (search, hash, expected) => {
    expect(wantsStartupDraw(search, hash)).toBe(expected);
  });
});
