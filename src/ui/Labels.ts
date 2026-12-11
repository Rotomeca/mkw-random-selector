import type { Notice } from '../application/AppState';
import type { CourseCategory } from '../domain/Course';
import type { DrawMode, ToggleableCategory } from '../domain/DrawSettings';
import type { DrawStats } from '../domain/DrawStats';

export function plural(count: number, one: string, many: string): string {
  return `${count} ${count > 1 ? many : one}`;
}

export const APP_LABELS = {
  appName: 'Tirage de circuits',
  brand: 'Tirage du circuit',
  deskTabsLabel: 'Que tirer ?',
  deskTabCourses: 'Circuits',
  deskTabRallies: 'Rallyes',
  themeLabel: "Mode d'affichage",
  pageKickerCourses: 'Courses en 3 tours · jamais de routes',
  pageTitleCourses: 'Circuits',
  pageKickerRallies: "Mode Survie · 6 courses d'affilée",
  pageTitleRallies: 'Rallyes',
  pageNoteRallies: 'Même mode de tirage que les circuits, compteurs à part.',
  modeApplies: "S'applique aux circuits comme aux rallyes.",
  displayTitle: 'Affichage',
  ambianceLabel: 'Ambiance',
  displayHelp: "Le mode clair ou sombre se règle depuis l'en-tête.",
  openSettings: 'Réglages du tirage',
  closeSettings: 'Fermer les réglages',
  settingsTitle: 'Réglages',
  modeTitle: 'Mode de tirage',
  draw: 'Tirer un circuit',
  drawRally: 'Tirer un rallye',
  reset: 'Remettre les compteurs à zéro',
  dataTitle: 'Vos données',
  export: 'Exporter mes données',
  import: 'Importer des données',
  coursesTitle: 'Circuits',
  experienceTitle: 'Expérience',
  soundSwitch: 'Sons de la roulette',
  announceSwitch: 'Annonce en plein écran',
  announceClose: "C'est parti",
  announceHintTouch: "ou touchez l'écran",
  announceHintClick: "ou cliquez n'importe où",
  shakeSwitchMobile: 'Secouer le téléphone pour tirer',
  shakeSwitchWide: "Secouer l'appareil pour tirer",
  shakeWideHelp: 'La secousse ne fonctionne que sur téléphone ou tablette.',
  wakeLockSwitch: "Garder l'écran allumé",
  selectLabel: 'Choisir les circuits à exclure',
  resetExclusions: 'Tout réintégrer',
  finishSelection: 'Terminer la sélection',
  selectBanner: "Touchez un circuit pour l'exclure du tirage ou le réintégrer. Au moins un circuit reste toujours en jeu.",
  longPressTip: "Astuce : un appui long sur un circuit l'exclut du tirage.",
  excludedBadge: 'Exclu',
  newBadge: 'Nouveau',
  confirmTitle: 'Remplacer vos données ?',
  confirmCancel: 'Annuler',
  confirmReplace: 'Remplacer',
  tabsLabel: 'Affichage',
  tabCircuits: 'Circuits',
  tabHistory: 'Historique',
  tabSurvie: 'Survie',
  resultLabel: 'Circuit tiré',
  gridLabel: 'Tous les circuits',
  gridTitle: 'Les circuits en jeu',
  historyLabel: 'Historique',
  historyTitle: 'Derniers circuits',
  noHistory: "Aucun tirage pour l'instant.",
  alreadyDrawn: 'Déjà tiré dans ce cycle',
  newCycle: 'Tous les circuits sont passés : nouveau cycle.',
  newRallyCycle: 'Tous les rallyes sont passés : nouveau cycle.',
  rallyResultLabel: 'Rallye tiré',
  rallyStageResult: 'Prochain rallye',
  rallyAnnounceKicker: 'Survie · prochain rallye',
  rallyBadge: 'Survie · 6 courses',
  rallyStageHint: 'Tirez un rallye pour une Survie au hasard.',
  ralliesLabel: 'Rallyes du mode Survie',
  ralliesTitle: (count: number): string => `Les ${count} rallyes`,
  rallyHistoryTitle: 'Derniers rallyes',
  noRallyHistory: "Aucun rallye tiré pour l'instant.",
  stopStart: 'Départ',
  stopFinish: 'Arrivée',
  stageIdle: 'En attente',
  stageSpinning: 'Tirage en cours…',
  stageResult: 'Prochaine course',
  stageEmptyName: 'Prêt à tirer',
  stageEmptyHint: 'Appuyez sur « Tirer » pour commencer.',
} as const;

export const MODE_LABELS: Readonly<Record<DrawMode, { label: string; help: string }>> = {
  pure: {
    label: 'Aléatoire',
    help: 'Chaque circuit a la même chance à chaque tirage, même s’il vient de sortir.',
  },
  unique: {
    label: 'Sans doublon',
    help: 'Aucun circuit ne revient tant que tous ne sont pas passés. Ensuite, un nouveau cycle commence.',
  },
  least: {
    label: 'Moins tirés',
    help: 'Le tirage se fait parmi les circuits les moins sortis : ils rattrapent leur retard.',
  },
};

export const CATEGORY_LABELS: Readonly<Record<ToggleableCategory, { switchLabel: string; badge: string }>> = {
  remix: { switchLabel: 'Tracés alternatifs', badge: 'Mise à jour 1.9.0' },
  retro: { switchLabel: 'Circuits rétro SNES', badge: 'Rétro SNES' },
};

export function categoryBadge(category: CourseCategory): string | null {
  return category === 'base' ? null : CATEGORY_LABELS[category].badge;
}

export function summaryLine(mode: DrawMode, stats: DrawStats): string {
  const base = `${MODE_LABELS[mode].label} · ${plural(stats.poolSize, 'circuit', 'circuits')}`;
  return mode === 'unique' ? `${base} · ${plural(stats.remaining, 'restant', 'restants')}` : base;
}

export function statLine(mode: DrawMode, stats: DrawStats): string {
  switch (mode) {
    case 'unique':
      return `${plural(stats.remaining, 'circuit restant', 'circuits restants')} sur ${stats.poolSize} dans ce cycle`;
    case 'least':
      return `${plural(stats.leastDrawnCount, 'circuit', 'circuits')} au plus bas (${plural(stats.minCount, 'tirage', 'tirages')})`;
    case 'pure':
      return `Chances égales : 1 sur ${stats.poolSize}`;
  }
}

export function totalLine(courses: number, rallies: number): string {
  return `${plural(courses, 'circuit tiré', 'circuits tirés')} et ${plural(rallies, 'rallye tiré', 'rallyes tirés')} depuis la dernière remise à zéro`;
}

/** Libellé d'une étape d'un rallye : « Départ », « Étape 1 » à « Étape 4 », « Arrivée ». */
export function stopLabel(index: number, count: number): string {
  if (index === 0) return APP_LABELS.stopStart;
  return index === count - 1 ? APP_LABELS.stopFinish : `Étape ${index}`;
}

export function rallyStatLine(mode: DrawMode, stats: DrawStats): string {
  switch (mode) {
    case 'unique':
      return `${plural(stats.remaining, 'rallye restant', 'rallyes restants')} sur ${stats.poolSize} dans ce cycle`;
    case 'least':
      return `${plural(stats.leastDrawnCount, 'rallye', 'rallyes')} au plus bas (${plural(stats.minCount, 'tirage', 'tirages')})`;
    case 'pure':
      return `Chances égales : 1 sur ${stats.poolSize}`;
  }
}

export function newRalliesLine(count: number): string {
  return `${plural(count, 'nouveau rallye', 'nouveaux rallyes')} à découvrir`;
}

/** « Départ → Arrivée » d'un rallye, ou le parcours entier (« A → B → … → F »). */
export function routeLine(names: readonly string[]): string {
  return names.join(' → ');
}

export function rallyVersionLabel(addedIn: string): string {
  return addedIn === '1.0.0' ? 'Jeu de base' : `Mise à jour ${addedIn}`;
}

export function drawnTimesLabel(count: number): string {
  return `Tiré ${count} fois`;
}

export function importConfirmText(total: number): string {
  return `Le fichier contient ${plural(total, 'tirage', 'tirages')}. Vos compteurs, votre historique et vos réglages actuels seront remplacés.`;
}

/** Texte d'un message temporaire ; `detail` complète certains messages (nom du fichier exporté). */
export function noticeText(notice: Notice, detail: string | null): string {
  switch (notice) {
    case 'newCycle':
      return APP_LABELS.newCycle;
    case 'newRallyCycle':
      return APP_LABELS.newRallyCycle;
    case 'exported':
      return `Fichier « ${detail ?? ''} » exporté.`;
    case 'exportFailed':
      return "L'export n'a pas pu se faire sur cet appareil.";
    case 'imported':
      return 'Données importées.';
    case 'excluded':
      return `« ${detail ?? ''} » exclu du tirage.`;
    case 'reinstated':
      return `« ${detail ?? ''} » réintégré au tirage.`;
    case 'allReinstated':
      return 'Tous les circuits sont de nouveau en jeu.';
    case 'lastCourse':
      return 'Au moins un circuit doit rester en jeu.';
    case 'shakeDenied':
      return 'Accès aux mouvements refusé.';
    case 'shakeUnsupported':
      return 'Cet appareil ne détecte pas les secousses.';
    case 'wakeLockOn':
      return "L'écran restera allumé tant que l'application est ouverte.";
    case 'wakeLockUnsupported':
      return 'Votre navigateur ne permet pas de garder l’écran allumé.';
    case 'wakeLockFailed':
      return "Impossible de garder l'écran allumé pour le moment.";
    case 'invalidFile':
      return "Ce fichier n'est pas une sauvegarde valide du tirage.";
  }
}

export function poolLine(inPlay: number, excluded: number): string {
  const base = `${plural(inPlay, 'circuit', 'circuits')} en jeu`;
  return excluded > 0 ? `${base} · ${plural(excluded, 'exclu', 'exclus')}` : base;
}

export function excludedLine(count: number): string {
  return plural(count, 'circuit exclu', 'circuits exclus');
}

/** Nom accessible d'une vignette : le circuit, son état d'exclusion et, hors sélection, le geste à faire. */
export function tileLabel(name: string, excluded: boolean, selecting: boolean): string {
  const state = excluded ? `${name}, exclu` : name;
  return selecting ? state : `${state}. Appui long pour ${excluded ? 'réintégrer' : 'exclure'}`;
}

export function newCoursesLine(count: number): string {
  return `${plural(count, 'nouveau circuit', 'nouveaux circuits')} à découvrir`;
}
