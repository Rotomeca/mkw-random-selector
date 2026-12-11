import '@fontsource/figtree/latin-400.css';
import '@fontsource/figtree/latin-600.css';
import '@fontsource/fraunces/latin-600.css';
import '../design-system/tokens.css';
import '../design-system/components/bundle.css';
import '../design-system/components/bundle.js';
import './ui/styles.css';

import { registerSW } from 'virtual:pwa-register';
import { AppActions } from './application/AppActions';
import { createInitialState } from './application/AppState';
import { bindPersistence } from './application/bindPersistence';
import { DrawController } from './application/DrawController';
import { Store } from './application/Store';
import { Catalog } from './domain/Catalog';
import { RallyCatalog } from './domain/RallyCatalog';
import { DrawService } from './domain/DrawService';
import { StrategyRegistry } from './domain/strategies/StrategyRegistry';
import { STARTUP_DRAW_DELAY_MS, wantsStartupDraw } from './application/startupAction';
import { BrowserFileTransfer } from './infrastructure/BrowserFileTransfer';
import { DeviceMotionShakeDetector } from './infrastructure/DeviceMotionShakeDetector';
import { NavigatorWakeLock } from './infrastructure/NavigatorWakeLock';
import { decodeSnapshot, encodeSnapshot } from './infrastructure/snapshotCodec';
import { LocalStorageStateRepository } from './infrastructure/LocalStorageStateRepository';
import { loadCourses, loadLatestUpdate } from './infrastructure/loadCourses';
import { loadRallies, loadRalliesLatestUpdate } from './infrastructure/loadRallies';
import { MediaQueryMotionPreference } from './infrastructure/MediaQueryMotionPreference';
import { NavigatorHaptics } from './infrastructure/NavigatorHaptics';
import { WebAudioSoundPlayer } from './infrastructure/WebAudioSoundPlayer';
import { TimerScheduler } from './infrastructure/TimerScheduler';
import { App } from './ui/App';
import { ViewModelFactory } from './ui/viewModels';
import { WideViewport } from './ui/WideViewport';

function bootstrap(root: HTMLElement): void {
  const courses = loadCourses();
  const rallies = loadRallies(courses);
  const random = Math.random;
  const repository = new LocalStorageStateRepository();

  const store = new Store(createInitialState(repository.load()));
  bindPersistence(store, repository);

  const scheduler = new TimerScheduler();
  const haptics = new NavigatorHaptics();
  const sound = new WebAudioSoundPlayer(`${import.meta.env.BASE_URL}officiel/roulette.mp3`);
  const controller = new DrawController({
    store,
    courses,
    rallies,
    drawService: new DrawService(StrategyRegistry.createDefault(), random),
    random,
    scheduler,
    haptics,
    sound,
    motion: new MediaQueryMotionPreference(),
  });

  const actions = new AppActions(store, {
    courses,
    haptics,
    sound,
    files: new BrowserFileTransfer(),
    scheduler,
    now: () => new Date(),
    encode: encodeSnapshot,
    decode: decodeSnapshot,
    shake: new DeviceMotionShakeDetector(),
    wakeLock: new NavigatorWakeLock(),
    onShake: () => controller.drawFromShake(),
  });

  new App({
    store,
    actions,
    controller,
    viewModels: new ViewModelFactory(new Catalog(courses, loadLatestUpdate()), new RallyCatalog(rallies, loadRalliesLatestUpdate())),
    viewport: new WideViewport(),
  }).mount(root);

  actions.restoreDeviceFeatures();
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') actions.resumeWakeLock();
  });
  runStartupAction(controller, scheduler);
}

/** Raccourci d'icône : `?action=tirer` lance un tirage juste après le premier rendu, une seule fois. */
function runStartupAction(controller: DrawController, scheduler: TimerScheduler): void {
  if (!wantsStartupDraw(window.location.search, window.location.hash)) return;
  // L'adresse est nettoyée tout de suite : un rechargement ne doit pas relancer de tirage.
  window.history.replaceState(null, '', window.location.pathname);
  scheduler.schedule(() => controller.draw(), STARTUP_DRAW_DELAY_MS);
}

const root = document.getElementById('app');
if (root) bootstrap(root);
registerSW({ immediate: true });
