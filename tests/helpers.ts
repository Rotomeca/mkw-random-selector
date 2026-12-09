import type { CancelTask, Haptics, MotionPreference, Scheduler } from '../src/application/ports';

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

export class FakeMotion implements MotionPreference {
  constructor(public reduced = false) {}
  prefersReducedMotion(): boolean {
    return this.reduced;
  }
}
