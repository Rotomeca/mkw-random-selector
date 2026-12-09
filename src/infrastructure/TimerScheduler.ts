import type { CancelTask, Scheduler } from '../application/ports';

export class TimerScheduler implements Scheduler {
  schedule(task: () => void, delayMs: number): CancelTask {
    const handle = setTimeout(task, delayMs);
    return () => clearTimeout(handle);
  }
}
