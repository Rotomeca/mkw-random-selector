import { AppActions } from '../src/application/AppActions';
import type { AppState } from '../src/application/AppState';
import type {
  CancelTask,
  DownloadResult,
  FileTransfer,
  Haptics,
  MotionPreference,
  Scheduler,
  SoundPlayer,
} from '../src/application/ports';
import type { Course } from '../src/domain/Course';
import type { Store } from '../src/application/Store';
import { decodeSnapshot, encodeSnapshot } from '../src/infrastructure/snapshotCodec';

/** Planificateur manuel : les tâches s'exécutent quand le test avance le temps. */
export class FakeScheduler implements Scheduler {
  private now = 0;
  private tasks: { at: number; run: () => void; cancelled: boolean }[] = [];

  schedule(task: () => void, delayMs: number): CancelTask {
    const entry = { at: this.now + delayMs, run: task, cancelled: false };
    this.tasks.push(entry);
    return () => {
      entry.cancelled = true;
    };
  }

  advance(ms: number): void {
    const target = this.now + ms;
    for (;;) {
      const next = this.tasks
        .filter((entry) => !entry.cancelled && entry.at <= target)
        .sort((a, b) => a.at - b.at)[0];
      if (!next) break;
      this.now = next.at;
      this.tasks = this.tasks.filter((entry) => entry !== next);
      next.run();
    }
    this.now = target;
  }
}

export class FakeHaptics implements Haptics {
  readonly calls: (number | readonly number[])[] = [];
  vibrate(pattern: number | readonly number[]): void {
    this.calls.push(pattern);
  }
}

export class FakeSound implements SoundPlayer {
  readonly calls: string[] = [];
  unlock(): void {
    this.calls.push('unlock');
  }
  startRoulette(durationMs: number): void {
    this.calls.push(`start:${durationMs > 0 ? 'ok' : 'zero'}`);
  }
  tick(): void {
    this.calls.push('tick');
  }
  stopRoulette(): void {
    this.calls.push('stop');
  }
  arrival(): void {
    this.calls.push('arrival');
  }
  preview(): void {
    this.calls.push('preview');
  }
  count(name: string): number {
    return this.calls.filter((call) => call === name).length;
  }
}

export class FakeMotion implements MotionPreference {
  constructor(public reduced = false) {}
  prefersReducedMotion(): boolean {
    return this.reduced;
  }
}

export class FakeFileTransfer implements FileTransfer {
  readonly downloads: { fileName: string; content: string }[] = [];
  nextDownload: DownloadResult = 'saved';
  nextPick: string | null = null;

  download(fileName: string, content: string): Promise<DownloadResult> {
    this.downloads.push({ fileName, content });
    return Promise.resolve(this.nextDownload);
  }

  pick(): Promise<string | null> {
    return Promise.resolve(this.nextPick);
  }
}

export const FIXED_DATE = new Date(2026, 11, 9, 14, 30);

/** `AppActions` câblé sur des fausses dépendances ; renvoie aussi les fakes pour les assertions. */
export function createActions(
  store: Store<AppState>,
  courses: readonly Course[] = [],
): {
  actions: AppActions;
  files: FakeFileTransfer;
  scheduler: FakeScheduler;
  haptics: FakeHaptics;
  sound: FakeSound;
} {
  const files = new FakeFileTransfer();
  const scheduler = new FakeScheduler();
  const haptics = new FakeHaptics();
  const sound = new FakeSound();
  const actions = new AppActions(store, {
    courses,
    haptics,
    sound,
    files,
    scheduler,
    now: () => FIXED_DATE,
    encode: encodeSnapshot,
    decode: decodeSnapshot,
  });
  return { actions, files, scheduler, haptics, sound };
}
