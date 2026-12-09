/** Une vue possède son élément racine et se met à jour à partir de données déjà préparées. */
export interface View<T> {
  readonly element: HTMLElement;
  render(model: T): void;
}
