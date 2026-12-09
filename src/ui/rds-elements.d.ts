/** Types minimaux des Web Components du design system utilisés par l'application. */
export interface RdsSegmentedControlElement extends HTMLElement {
  value: string;
}

export interface RdsSwitchElement extends HTMLElement {
  checked: boolean;
}

declare global {
  interface HTMLElementTagNameMap {
    'rds-segmented-control': RdsSegmentedControlElement;
    'rds-switch': RdsSwitchElement;
    'rds-badge': HTMLElement;
    'rds-icon': HTMLElement;
    'rds-icon-button': HTMLElement;
    'rds-primary-button': HTMLElement;
    'rds-secondary-button': HTMLElement;
    'rds-tertiary-button': HTMLElement;
  }
}
