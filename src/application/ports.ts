import type { Snapshot } from './AppState';

/** Persistance de l'état : ne lève jamais d'erreur, repart de l'état par défaut si besoin. */
export interface StateRepository {
  load(): Snapshot;
  save(snapshot: Snapshot): void;
}

export type CancelTask = () => void;

export interface Scheduler {
  schedule(task: () => void, delayMs: number): CancelTask;
}

export interface Haptics {
  vibrate(pattern: number | readonly number[]): void;
}

export interface MotionPreference {
  prefersReducedMotion(): boolean;
}
