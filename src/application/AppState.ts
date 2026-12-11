import { DEFAULT_SETTINGS, type DrawSettings } from '../domain/DrawSettings';
import { EMPTY_DRAW_STATE, type DrawState } from '../domain/DrawState';
import { EMPTY_RALLY_DRAW_STATE, type RallyDrawState } from '../domain/RallyDrawState';

export type View = 'circuits' | 'history' | 'survie';

export const VIEWS: readonly View[] = ['circuits', 'history', 'survie'];

/** Ce qui se tire : un circuit, ou un rallye (mode Survie). */
export type DrawKind = 'course' | 'rally';

/** Message temporaire affiché à l'utilisateur ; le texte relève de l'interface. */
export type Notice =
  | 'newCycle'
  | 'newRallyCycle'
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
  /** Ce que la roulette tire ; `null` quand elle est arrêtée. */
  readonly kind: DrawKind | null;
  /** Circuit ou rallye actuellement en surbrillance pendant la roulette. */
  readonly hitId: string | null;
}

/** Ce qui est conservé d'une session à l'autre. */
export interface Snapshot {
  readonly settings: DrawSettings;
  readonly draw: DrawState;
  /** Compteurs, cycle et historique des rallyes (mode Survie). */
  readonly rally: RallyDrawState;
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
  /** Rallye du dernier tirage validé. */
  readonly pickedRallyId: string | null;
  /** Nature du dernier tirage validé : l'annonce plein écran en dépend. */
  readonly lastKind: DrawKind;
  /** Incrémenté à chaque tirage validé : relance l'animation d'entrée de la carte. */
  readonly revealCount: number;
  readonly notice: Notice | null;
  /** Précision propre au message (par exemple le nom du fichier exporté). */
  readonly noticeDetail: string | null;
  /** Sauvegarde lue et valide, en attente de la confirmation de l'utilisateur. */
  readonly pendingImport: Snapshot | null;
}

export const DEFAULT_SNAPSHOT: Snapshot = { settings: DEFAULT_SETTINGS, draw: EMPTY_DRAW_STATE, rally: EMPTY_RALLY_DRAW_STATE };

export function createInitialState(snapshot: Snapshot): AppState {
  return {
    ...snapshot,
    view: 'circuits',
    settingsOpen: false,
    selecting: false,
    roulette: { spinning: false, kind: null, hitId: null },
    announcing: false,
    pickedId: null,
    pickedRallyId: null,
    lastKind: 'course',
    revealCount: 0,
    notice: null,
    noticeDetail: null,
    pendingImport: null,
  };
}
