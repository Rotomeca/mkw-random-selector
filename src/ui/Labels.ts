import type { Notice } from '../application/AppState';
import type { CourseCategory } from '../domain/Course';
import type { DrawMode, ToggleableCategory } from '../domain/DrawSettings';
import type { DrawStats } from '../domain/DrawStats';

export function plural(count: number, one: string, many: string): string {
  return `${count} ${count > 1 ? many : one}`;
}

export const APP_LABELS = {
  appName: 'Tirage de circuits',
  kicker: 'Mario Kart World · courses en 3 tours',
  intro: 'Uniquement des circuits complets, jamais de routes. Choisissez une façon de tirer, puis lancez la roulette.',
  openSettings: 'Réglages du tirage',
  closeSettings: 'Fermer les réglages',
  settingsTitle: 'Réglages',
  modeTitle: 'Mode de tirage',
  draw: 'Tirer un circuit',
  reset: 'Remettre les compteurs à zéro',
  dataTitle: 'Vos données',
  export: 'Exporter mes données',
  import: 'Importer des données',
  coursesTitle: 'Circuits',
  challengesTitle: 'Défis',
  challengesHelp: 'Par exemple : sans objets, pilote imposé, dernier au départ.',
  challengesSwitch: 'Ajouter un défi à chaque tirage',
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
  resultLabel: 'Circuit tiré',
  gridLabel: 'Tous les circuits',
  gridTitle: 'Les circuits en jeu',
  historyLabel: 'Historique',
  historyTitle: 'Derniers tirages',
  noHistory: "Aucun tirage pour l'instant.",
  alreadyDrawn: 'Déjà tiré dans ce cycle',
  newCycle: 'Tous les circuits sont passés : nouveau cycle.',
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

export function summaryLine(mode: DrawMode, stats: DrawStats, challenges: boolean): string {
  const base = `${MODE_LABELS[mode].label} · ${plural(stats.poolSize, 'circuit', 'circuits')}`;
  const withRemaining = mode === 'unique' ? `${base} · ${plural(stats.remaining, 'restant', 'restants')}` : base;
  return challenges ? `${withRemaining} · défis` : withRemaining;
}

export function challengeLabel(label: string): string {
  return `Défi : ${label}`;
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

export function totalLine(total: number): string {
  return `${plural(total, 'tirage', 'tirages')} depuis la dernière remise à zéro`;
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
