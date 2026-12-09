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

export type DownloadResult = 'saved' | 'cancelled' | 'failed';

/** Échange de fichiers avec l'appareil : enregistrement d'une sauvegarde, choix d'un fichier à importer. */
export interface FileTransfer {
  download(fileName: string, content: string): Promise<DownloadResult>;
  /** Contenu texte du fichier choisi, ou `null` si l'utilisateur renonce ou si la lecture échoue. */
  pick(): Promise<string | null>;
}

export interface MotionPreference {
  prefersReducedMotion(): boolean;
}
