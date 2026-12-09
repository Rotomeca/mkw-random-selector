import { DEFAULT_SETTINGS, type DrawSettings } from '../domain/DrawSettings';
import { EMPTY_DRAW_STATE, type DrawState } from '../domain/DrawState';

export type View = 'circuits' | 'history';

export const VIEWS: readonly View[] = ['circuits', 'history'];

/** Message temporaire affiché à l'utilisateur ; le texte relève de l'interface. */
export type Notice =
  | 'newCycle'
  | 'exported'
  | 'exportFailed'
  | 'imported'
  | 'invalidFile'
  | 'excluded'
  | 'reinstated'
  | 'allReinstated'
  | 'lastCourse'
  | 'shakeDenied'
  | 'shakeUnsupported'
  | 'wakeLockOn'
  | 'wakeLockUnsupported'
  | 'wakeLockFailed';

export interface RouletteState {
  readonly spinning: boolean;
  /** Circuit actuellement en surbrillance pendant la roulette. */
  readonly hitId: string | null;
}

/** Ce qui est conservé d'une session à l'autre. */
export interface Snapshot {
  readonly settings: DrawSettings;
  readonly draw: DrawState;
}

export interface AppState extends Snapshot {
  readonly view: View;
  readonly settingsOpen: boolean;
  /** Mode « choisir les circuits à exclure » : un clic sur une vignette bascule son exclusion. */
  readonly selecting: boolean;
  readonly roulette: RouletteState;
  /** L'annonce plein écran du dernier tirage est affichée. */
  readonly announcing: boolean;
  readonly pickedId: string | null;
  /** Défi du dernier tirage validé. */
  readonly pickedChallengeId: string | null;
  /** Incrémenté à chaque tirage validé : relance l'animation d'entrée de la carte. */
  readonly revealCount: number;
  readonly notice: Notice | null;
  /** Précision propre au message (par exemple le nom du fichier exporté). */
  readonly noticeDetail: string | null;
  /** Sauvegarde lue et valide, en attente de la confirmation de l'utilisateur. */
  readonly pendingImport: Snapshot | null;
}

export const DEFAULT_SNAPSHOT: Snapshot = { settings: DEFAULT_SETTINGS, draw: EMPTY_DRAW_STATE };

export function createInitialState(snapshot: Snapshot): AppState {
  return {
    ...snapshot,
    view: 'circuits',
    settingsOpen: false,
    selecting: false,
    roulette: { spinning: false, hitId: null },
    announcing: false,
    pickedId: null,
    pickedChallengeId: null,
    revealCount: 0,
    notice: null,
    noticeDetail: null,
    pendingImport: null,
  };
}
