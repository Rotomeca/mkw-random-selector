import type { ToggleableCategory } from '../domain/DrawSettings';
import { isDrawMode, type DrawMode } from '../domain/DrawSettings';
import { EMPTY_DRAW_STATE } from '../domain/DrawState';
import type { AppState, Notice, Snapshot, View } from './AppState';
import type { FileTransfer, Scheduler, CancelTask } from './ports';
import type { Store } from './Store';

export interface AppActionsDeps {
  readonly files: FileTransfer;
  readonly scheduler: Scheduler;
  readonly now: () => Date;
  /** Transforme l'état courant en contenu de fichier d'export. */
  readonly encode: (snapshot: Snapshot, exportedAt: Date) => string;
  /** Relit un fichier d'export ; `null` s'il n'est pas valide. */
  readonly decode: (json: string) => Snapshot | null;
}

const NOTICE_DURATION_MS = 4000;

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

  setView(view: View): void {
    this.store.patch({ view });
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
        : { ...state, draw: EMPTY_DRAW_STATE, pickedId: null, notice: null },
    );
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
      pickedId: null,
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
