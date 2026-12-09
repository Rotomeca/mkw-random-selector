export type Attributes = Readonly<Record<string, string | boolean | undefined>>;
export type Child = Node | string;

/** Crée un élément ; `true` pose un attribut booléen, `false` et `undefined` l'omettent. */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attributes: Attributes = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  for (const [name, value] of Object.entries(attributes)) {
    if (typeof value === 'string') element.setAttribute(name, value);
    else if (value === true) element.setAttribute(name, '');
  }
  element.append(...children);
  return element;
}

/** Écrit le texte seulement s'il change, pour éviter des mutations inutiles du DOM. */
export function setText(element: Element, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}

export function setFlag(element: Element, attribute: string, enabled: boolean): void {
  element.toggleAttribute(attribute, enabled);
}

export function setClass(element: Element, className: string, enabled: boolean): void {
  element.classList.toggle(className, enabled);
}
