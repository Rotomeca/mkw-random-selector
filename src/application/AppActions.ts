import type { Course } from '../domain/Course';
import { isDrawMode, toggleExcluded, type DrawMode, type ToggleableCategory } from '../domain/DrawSettings';
import { EMPTY_DRAW_STATE } from '../domain/DrawState';
import type { AppState, Notice, Snapshot, View } from './AppState';
import type { CancelTask, FileTransfer, Haptics, ScreenWakeLock, Scheduler, ShakeDetector, SoundPlayer } from './ports';
import type { Store } from './Store';

export interface AppActionsDeps {
  readonly courses: readonly Course[];
  readonly files: FileTransfer;
  readonly haptics: Haptics;
  readonly sound: SoundPlayer;
  readonly shake: ShakeDetector;
  readonly wakeLock: ScreenWakeLock;
  /** Lancement d'un tirage par une secousse (le contrôleur décide s'il est possible). */
  readonly onShake: () => void;
  readonly scheduler: Scheduler;
  readonly now: () => Date;
  /** Transforme l'état courant en contenu de fichier d'export. */
  readonly encode: (snapshot: Snapshot, exportedAt: Date) => string;
  /** Relit un fichier d'export ; `null` s'il n'est pas valide. */
  readonly decode: (json: string) => Snapshot | null;
}

const NOTICE_DURATION_MS = 4000;
const EXCLUSION_VIBRATION_MS = 15;

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Nom du fichier d'export : `tirage-mkw-AAAA-MM-JJ.json`. */
export function exportFileName(date: Date): string {
  return `tirage-mkw-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`;
}

/** Actions de l'interface : réglages, navigation, remise à zéro, export et import. */
export class AppActions {
  private cancelNotice: CancelTask | null = null;

  constructor(
    private readonly store: Store<AppState>,
    private readonly deps: AppActionsDeps,
  ) {}

  setMode(mode: DrawMode): void {
    if (!isDrawMode(mode)) return;
    this.store.update((state) =>
      state.settings.mode === mode ? state : { ...state, settings: { ...state.settings, mode }, notice: null },
    );
  }

  setCategoryEnabled(category: ToggleableCategory, enabled: boolean): void {
    this.store.update((state) =>
      state.settings[category] === enabled
        ? state
        : { ...state, settings: { ...state.settings, [category]: enabled }, notice: null },
    );
  }

  setChallengesEnabled(enabled: boolean): void {
    this.store.update((state) =>
      state.settings.challenges === enabled
        ? state
        : { ...state, settings: { ...state.settings, challenges: enabled }, notice: null },
    );
  }

  /** Active ou coupe les sons ; l'activer joue un court son de contrôle (geste de l'utilisateur). */
  setSoundEnabled(enabled: boolean): void {
    const { settings } = this.store.state;
    if (settings.sound === enabled) return;
    if (enabled) {
      this.deps.sound.unlock();
      this.deps.sound.preview();
    } else {
      this.deps.sound.stopRoulette();
    }
    this.store.update((state) => ({ ...state, settings: { ...state.settings, sound: enabled }, notice: null }));
  }

  setAnnounceEnabled(enabled: boolean): void {
    this.store.update((state) =>
      state.settings.announce === enabled
        ? state
        : { ...state, settings: { ...state.settings, announce: enabled }, announcing: enabled && state.announcing, notice: null },
    );
  }

  closeAnnounce(): void {
    this.store.patch({ announcing: false });
  }

  /**
   * Active ou coupe « secouer pour tirer ». La demande de permission iOS part dans le même appel
   * synchrone que le geste : rien (ni `await`, ni changement d'état) ne doit la précéder.
   */
  setShakeEnabled(enabled: boolean): void {
    if (!enabled) {
      this.deps.shake.stop();
      this.setFlag('shake', false);
      return;
    }
    const permission = this.deps.shake.start(this.deps.onShake, true);
    this.setFlag('shake', true);
    void permission.then((result) => {
      if (result === 'granted') return;
      this.deps.shake.stop();
      this.setFlag('shake', false);
      this.flash(result === 'denied' ? 'shakeDenied' : 'shakeUnsupported');
    });
  }

  /** Active ou coupe le maintien de l'écran allumé. */
  async setWakeLockEnabled(enabled: boolean): Promise<void> {
    if (!enabled) {
      this.deps.wakeLock.release();
      this.setFlag('wakeLock', false);
      return;
    }
    this.setFlag('wakeLock', true);
    const result = await this.deps.wakeLock.acquire();
    if (result === 'acquired') {
      this.flash('wakeLockOn');
      return;
    }
    this.setFlag('wakeLock', false);
    this.flash(result === 'unsupported' ? 'wakeLockUnsupported' : 'wakeLockFailed');
  }

  /** Au démarrage : réattache les capteurs déjà activés, sans redemander de permission ni afficher de message. */
  restoreDeviceFeatures(): void {
    const { shake, wakeLock } = this.store.state.settings;
    if (shake) void this.deps.shake.start(this.deps.onShake, false);
    if (wakeLock) void this.deps.wakeLock.acquire();
  }

  /** Retour au premier plan : le navigateur a relâché le verrou d'écran, on le redemande. */
  resumeWakeLock(): void {
    if (this.store.state.settings.wakeLock) void this.deps.wakeLock.acquire();
  }

  private setFlag(key: 'shake' | 'wakeLock', value: boolean): void {
    this.store.update((state) =>
      state.settings[key] === value ? state : { ...state, settings: { ...state.settings, [key]: value } },
    );
  }

  setView(view: View): void {
    this.store.update((state) =>
      state.view === view ? state : { ...state, view, selecting: view === 'circuits' ? state.selecting : false },
    );
  }

  openSettings(): void {
    this.store.patch({ settingsOpen: true });
  }

  closeSettings(): void {
    this.store.patch({ settingsOpen: false });
  }

  /** Vide compteurs, cycle, historique et total ; le mode et les interrupteurs sont conservés. */
  resetCounters(): void {
    this.store.update((state) =>
      state.roulette.spinning
        ? state
        : { ...state, draw: EMPTY_DRAW_STATE, pickedId: null, pickedChallengeId: null, notice: null },
    );
  }

  /** Entre ou sort du mode de sélection des circuits à exclure ; sur mobile, ferme les réglages. */
  setSelecting(selecting: boolean): void {
    this.store.update((state) => {
      if (state.selecting === selecting) return state;
      if (selecting && state.roulette.spinning) return state;
      return selecting
        ? { ...state, selecting, settingsOpen: false, view: 'circuits', notice: null }
        : { ...state, selecting };
    });
  }

  /** Exclut un circuit du tirage ou le réintègre ; refuse d'exclure le dernier circuit en jeu. */
  toggleExcluded(courseId: string): void {
    const { settings, roulette } = this.store.state;
    if (roulette.spinning) return;
    const next = toggleExcluded(settings, this.deps.courses, courseId);
    if (!next) {
      if (this.deps.courses.some((course) => course.id === courseId)) this.flash('lastCourse');
      return;
    }
    this.deps.haptics.vibrate(EXCLUSION_VIBRATION_MS);
    this.store.update((state) => ({ ...state, settings: next }));
    this.flash(next.excluded.includes(courseId) ? 'excluded' : 'reinstated', courseId);
  }

  resetExclusions(): void {
    if (this.store.state.settings.excluded.length === 0) return;
    this.store.update((state) => ({ ...state, settings: { ...state.settings, excluded: [] } }));
    this.flash('allReinstated');
  }

  /** Enregistre l'état de tirage et les réglages dans un fichier JSON. */
  async exportState(): Promise<void> {
    const exportedAt = this.deps.now();
    const fileName = exportFileName(exportedAt);
    const { settings, draw } = this.store.state;
    const content = this.deps.encode({ settings, draw }, exportedAt);
    const result = await this.deps.files.download(fileName, content);
    if (result === 'saved') this.flash('exported', fileName);
    else if (result === 'failed') this.flash('exportFailed');
  }

  /** Fait choisir un fichier puis le soumet à `importState`. */
  async chooseImportFile(): Promise<void> {
    if (this.store.state.roulette.spinning) return;
    const json = await this.deps.files.pick();
    if (json !== null) this.importState(json);
  }

  /** Valide le contenu d'un fichier ; s'il convient, demande la confirmation avant de remplacer les données. */
  importState(json: string): void {
    if (this.store.state.roulette.spinning) return;
    const snapshot = this.deps.decode(json);
    if (!snapshot) {
      this.flash('invalidFile');
      return;
    }
    this.store.patch({ pendingImport: snapshot, settingsOpen: false });
  }

  cancelImport(): void {
    this.store.patch({ pendingImport: null });
  }

  /** Remplace réglages et tirages par ceux du fichier confirmé. */
  confirmImport(): void {
    const { pendingImport, roulette } = this.store.state;
    if (!pendingImport || roulette.spinning) return;
    this.store.update((state) => ({
      ...state,
      settings: pendingImport.settings,
      draw: pendingImport.draw,
      pendingImport: null,
      selecting: false,
      announcing: false,
      pickedId: null,
      pickedChallengeId: null,
    }));
    this.flash('imported');
  }

  private flash(notice: Notice, detail: string | null = null): void {
    this.cancelNotice?.();
    this.store.patch({ notice, noticeDetail: detail });
    this.cancelNotice = this.deps.scheduler.schedule(
      () => this.store.patch({ notice: null, noticeDetail: null }),
      NOTICE_DURATION_MS,
    );
  }
}
