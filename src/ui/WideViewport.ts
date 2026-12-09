export const WIDE_QUERY = '(min-width: 900px)';

/** Dit si l'écran est assez large pour la disposition bureau (le reste se règle en CSS). */
export class WideViewport {
  private readonly query = window.matchMedia(WIDE_QUERY);

  isWide(): boolean {
    return this.query.matches;
  }

  onChange(listener: () => void): void {
    this.query.addEventListener('change', listener);
  }
}
