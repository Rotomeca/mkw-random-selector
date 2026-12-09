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

/** Sons de la roulette. Une implémentation peut ignorer ce qu'elle ne sait pas jouer. */
export interface SoundPlayer {
  /** À appeler dans un geste de l'utilisateur : les navigateurs interdisent le son avant. */
  unlock(): void;
  /**
   * Instants (ms) des étapes d'une roulette calée sur le son joué, si le son est disponible ;
   * `null` sinon (la roulette garde alors son rythme habituel).
   */
  rouletteTimeline(): readonly number[] | null;
  /** La roulette démarre et durera environ `durationMs`. */
  startRoulette(durationMs: number): void;
  /** Une étape de la roulette ; `progress` va de 0 (début) à 1 (arrêt). */
  tick(progress: number): void;
  stopRoulette(): void;
  /** Le circuit est tiré. */
  arrival(): void;
  /** Court son de contrôle, joué quand on active les sons. */
  preview(): void;
}

export type ShakePermission = 'granted' | 'denied' | 'unsupported';

/** Détection des secousses (capteur de mouvement). */
export interface ShakeDetector {
  /**
   * Commence à écouter. Avec `askPermission`, demande l'accès au capteur (iOS) : l'appel doit donc
   * se faire de façon synchrone dans le geste de l'utilisateur, avant tout `await`.
   */
  start(onShake: () => void, askPermission: boolean): Promise<ShakePermission>;
  stop(): void;
}

export type WakeLockResult = 'acquired' | 'unsupported' | 'failed';

/** Garde l'écran allumé. */
export interface ScreenWakeLock {
  /** Sans effet (et `acquired`) si le verrou est déjà tenu. */
  acquire(): Promise<WakeLockResult>;
  release(): void;
}

export interface MotionPreference {
  prefersReducedMotion(): boolean;
}
