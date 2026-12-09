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
import { DrawService } from './domain/DrawService';
import { StrategyRegistry } from './domain/strategies/StrategyRegistry';
import { BrowserFileTransfer } from './infrastructure/BrowserFileTransfer';
import { decodeSnapshot, encodeSnapshot } from './infrastructure/snapshotCodec';
import { LocalStorageStateRepository } from './infrastructure/LocalStorageStateRepository';
import { loadChallenges } from './infrastructure/loadChallenges';
import { loadCourses, loadLatestUpdate } from './infrastructure/loadCourses';
import { MediaQueryMotionPreference } from './infrastructure/MediaQueryMotionPreference';
import { NavigatorHaptics } from './infrastructure/NavigatorHaptics';
import { WebAudioSoundPlayer } from './infrastructure/WebAudioSoundPlayer';
import { TimerScheduler } from './infrastructure/TimerScheduler';
import { App } from './ui/App';
import { ViewModelFactory } from './ui/viewModels';
import { WideViewport } from './ui/WideViewport';

function bootstrap(root: HTMLElement): void {
  const courses = loadCourses();
  const challenges = loadChallenges();
  const random = Math.random;
  const repository = new LocalStorageStateRepository();

  const store = new Store(createInitialState(repository.load()));
  bindPersistence(store, repository);

  const scheduler = new TimerScheduler();
  const haptics = new NavigatorHaptics();
  const sound = new WebAudioSoundPlayer(`${import.meta.env.BASE_URL}officiel/roulette.mp3`);
  const actions = new AppActions(store, {
    courses,
    haptics,
    sound,
    files: new BrowserFileTransfer(),
    scheduler,
    now: () => new Date(),
    encode: encodeSnapshot,
    decode: decodeSnapshot,
  });

  const controller = new DrawController({
    store,
    courses,
    drawService: new DrawService(StrategyRegistry.createDefault(), random, challenges),
    random,
    scheduler,
    haptics,
    sound,
    motion: new MediaQueryMotionPreference(),
  });

  new App({
    store,
    actions,
    controller,
    viewModels: new ViewModelFactory(new Catalog(courses, loadLatestUpdate()), challenges),
    viewport: new WideViewport(),
  }).mount(root);
}

const root = document.getElementById('app');
if (root) bootstrap(root);
registerSW({ immediate: true });
