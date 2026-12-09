export const STARTUP_DRAW_DELAY_MS = 500;

/** Le raccourci d'icône ouvre l'application avec `?action=tirer` (ou `#tirer`) : un tirage doit partir. */
export function wantsStartupDraw(search: string, hash: string): boolean {
  return new URLSearchParams(search).get('action') === 'tirer' || hash === '#tirer';
}
