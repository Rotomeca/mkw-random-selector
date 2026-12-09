export type Listener<T> = (state: T) => void;
export type Unsubscribe = () => void;

/** Store observable minimal : un état immuable, des abonnés notifiés à chaque changement réel. */
export class Store<T> {
  private current: T;
  private readonly listeners = new Set<Listener<T>>();

  constructor(initial: T) {
    this.current = initial;
  }

  get state(): T {
    return this.current;
  }

  update(updater: (state: T) => T): void {
    const next = updater(this.current);
    if (Object.is(next, this.current)) return;
    this.current = next;
    [...this.listeners].forEach((listener) => listener(next));
  }

  /** Fusionne `partial` dans l'état ; sans effet si aucune valeur ne change. */
  patch(partial: Partial<T>): void {
    this.update((state) => {
      const unchanged = (Object.keys(partial) as (keyof T)[]).every((key) => Object.is(state[key], partial[key]));
      return unchanged ? state : { ...state, ...partial };
    });
  }

  subscribe(listener: Listener<T>): Unsubscribe {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }
}
