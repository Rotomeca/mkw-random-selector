import type { Rally } from './Rally';

/** L'ensemble des rallyes connus, avec accès par identifiant. */
export class RallyCatalog {
  private readonly index: ReadonlyMap<string, Rally>;

  constructor(
    readonly rallies: readonly Rally[],
    /** Version du jeu la plus récente couverte par `rallies.json`. */
    readonly latestUpdate: string | null = null,
  ) {
    this.index = new Map(rallies.map((rally) => [rally.id, rally]));
  }

  find(id: string | null): Rally | undefined {
    return id === null ? undefined : this.index.get(id);
  }
}
