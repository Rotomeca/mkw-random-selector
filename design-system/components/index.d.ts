/**
 * Rotomeca Design System — types des Web Components `rds-*` (documentation).
 * Les composants s'utilisent en HTML ; les classes sont exposées sur `window.Rotomeca`.
 */

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'warning' | 'danger' | 'success';
export type ControlSize = 'sm' | 'md' | 'lg';
export type Tone = 'neutral' | 'brand' | 'accent' | 'success' | 'warning' | 'danger';
export type FieldState = 'success' | 'error';
export type Placement = 'top' | 'bottom' | 'left' | 'right';

/** `<rds-button>` et ses raccourcis `rds-primary-button`, `rds-secondary-button`, `rds-tertiary-button`, `rds-danger-button`. */
export interface ButtonProps {
  variant?: ButtonVariant;
  size?: ControlSize;
  rounded?: boolean;
  disabled?: boolean;
  loading?: boolean;
  type?: 'button' | 'submit' | 'reset';
  /** Nom accessible, obligatoire sans texte. */
  label?: string;
  'icon-before'?: string;
  'icon-after'?: string;
  'icon-gap'?: string;
}
export type PrimaryButtonProps = Omit<ButtonProps, 'variant'>;
export type SecondaryButtonProps = Omit<ButtonProps, 'variant'>;
export type TertiaryButtonProps = Omit<ButtonProps, 'variant'>;
export type DangerButtonProps = Omit<ButtonProps, 'variant'>;

/** `<rds-icon-button>` — événement `rds-icon-button:toggle` `{ selected }`. */
export interface IconButtonProps extends Omit<ButtonProps, 'icon-before' | 'icon-after'> {
  icon: string;
  label: string;
  square?: boolean;
  toggle?: boolean;
  selected?: boolean;
  'selected-icon'?: string;
}

/** `<rds-badge>` */
export interface BadgeProps {
  tone?: Tone;
  appearance?: 'subtle' | 'bold';
  size?: 'sm' | 'md';
  icon?: string;
  dot?: boolean;
  count?: number;
  max?: number;
}

/** `<rds-message>` — texte d'aide / de validation (utilisé par les champs). */
export interface MessageProps {
  state?: '' | 'info' | 'success' | 'warning' | 'error';
  icon?: string;
}

/** `<rds-helper>` — bouton « ? » avec infobulle. */
export interface HelperProps {
  title?: string;
  text?: string;
  label?: string;
  placement?: Placement;
  size?: ControlSize;
}

/** `<rds-placeholder>` */
export interface PlaceholderProps {
  shape?: 'text' | 'circle' | 'pill' | 'rect';
  lines?: number;
  width?: string;
  height?: string;
  label?: string;
}

/** `<rds-picture>` — événements `rds-picture:load`, `rds-picture:error`. Slot `caption`. */
export interface PictureProps {
  src?: string;
  srcset?: string;
  sizes?: string;
  alt: string;
  ratio?: string;
  fit?: 'cover' | 'contain';
  rounded?: boolean;
  circle?: boolean;
  loading?: 'lazy' | 'eager';
  'fallback-icon'?: string;
}

/** `<rds-icon>` */
export interface IconProps {
  name: string;
  size?: ControlSize | (string & {});
  label?: string;
}

/** `<rds-date>` — événement `rds-date:change` `{ newValue, oldValue }`. */
export interface DateProps {
  date?: string;
  format?: string;
  locale?: string;
  'start-format'?: string;
}

/** `<rds-flexbox>` */
export interface FlexboxProps {
  mode?: 'row' | 'column';
  inverted?: boolean;
  align?: string;
  justify?: string;
  gap?: '1' | '1-5' | '2' | '3' | '4' | '6' | '8' | '12' | (string & {});
  wrap?: boolean;
}

/** `<rds-fragment>` — aucun attribut. */
export type FragmentProps = Record<string, never>;

/** `<rds-input>` et variantes. Slots : défaut (libellé), `hint`, `success`, `error`, `button`. */
export interface InputProps {
  name?: string;
  type?: string;
  value?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  readonly?: boolean;
  state?: FieldState;
  icon?: string;
  button?: ButtonVariant | '';
  'button-icon'?: string;
  'button-label'?: string;
  pattern?: string;
  minlength?: number;
  maxlength?: number;
  min?: string | number;
  max?: string | number;
  step?: string | number;
  autocomplete?: string;
  inputmode?: string;
}
export type InputTextProps = Omit<InputProps, 'type'>;
export type InputNumberProps = Omit<InputProps, 'type'>;
export type InputDateProps = Omit<InputProps, 'type'>;
export type InputTimeProps = Omit<InputProps, 'type'>;
export type InputSearchProps = Omit<InputProps, 'type'>;

/** `<rds-select>` — enfants `<option>` / `<optgroup>`. Slots `label`, `hint`, `success`, `error`. */
export interface SelectProps {
  name?: string;
  label?: string;
  placeholder?: string;
  required?: boolean;
  disabled?: boolean;
  state?: FieldState;
}

/** `<rds-radio>` */
export interface RadioProps {
  name: string;
  value: string;
  checked?: boolean;
  disabled?: boolean;
  required?: boolean;
}

/** `<rds-switch>` — événement `rds-switch:change` `{ checked }`. */
export interface SwitchProps {
  name?: string;
  value?: string;
  checked?: boolean;
  icons?: boolean;
  disabled?: boolean;
  required?: boolean;
  'label-position'?: 'start' | 'end';
}


export type InputPasswordProps = Omit<InputProps, 'type'>;
export type InputEmailProps = Omit<InputProps, 'type'>;
export type InputTelProps = Omit<InputProps, 'type'>;
export type InputUrlProps = Omit<InputProps, 'type'>;
export type InputDateTimeProps = Omit<InputProps, 'type'>;
export type InputColorProps = Omit<InputProps, 'type'>;
export type InputRangeProps = Omit<InputProps, 'type'>;

/** `<rds-tooltip>` */
export interface TooltipProps { text?: string; placement?: Placement; }

/** `<rds-checkbox>` — slot `hint`. */
export interface CheckboxProps { name?: string; value?: string; checked?: boolean; indeterminate?: boolean; required?: boolean; disabled?: boolean; state?: 'error'; }

/** `<rds-textarea>` — slots comme `rds-input`. */
export interface TextareaProps { name?: string; value?: string; placeholder?: string; rows?: number; 'max-rows'?: number; maxlength?: number; minlength?: number; resize?: 'none'; required?: boolean; disabled?: boolean; readonly?: boolean; state?: FieldState; }

/** `<rds-input-file>` — événement `rds-input-file:change` `{ files }`. */
export interface InputFileProps { name?: string; accept?: string; 'max-size'?: number; multiple?: boolean; required?: boolean; disabled?: boolean; 'button-text'?: string; 'drop-text'?: string; }

/** `<rds-link>` */
export interface LinkProps { href?: string; external?: boolean; variant?: 'standalone' | 'muted'; size?: 'sm' | 'lg'; 'icon-before'?: string; 'icon-after'?: string; download?: string; 'no-visited'?: boolean; }

/** `<rds-tag>` — événements `rds-tag:toggle`, `rds-tag:dismiss`. */
export interface TagProps { href?: string; selectable?: boolean; selected?: boolean; dismissible?: boolean; icon?: string; size?: 'sm' | 'md'; disabled?: boolean; value?: string; }

/** `<rds-segmented-control>` — enfants `<option value data-icon>`. */
export interface SegmentedControlProps { name?: string; label?: string; size?: 'lg'; full?: boolean; disabled?: boolean; }

/** `<rds-spinner>` */
export interface SpinnerProps { size?: 'sm' | 'md' | 'lg' | 'xl'; label?: string; 'inherit-color'?: boolean; }

/** `<rds-progress>` */
export interface ProgressProps { value?: number; max?: number; 'show-value'?: boolean; label?: string; tone?: 'success' | 'warning' | 'danger'; size?: ControlSize; }

/** `<rds-divider>` */
export interface DividerProps { orientation?: 'horizontal' | 'vertical'; strong?: boolean; spacing?: 'none' | 'sm' | 'lg'; }

/** `<rds-avatar>` */
export interface AvatarProps { name?: string; src?: string; size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl'; status?: 'online' | 'away' | 'busy' | 'offline'; shape?: 'square'; tone?: Tone; }

/** `<rds-alert>` — slots `title`, `actions` ; événement `rds-alert:close`. */
export interface AlertProps { type?: 'info' | 'success' | 'warning' | 'error'; heading?: string; icon?: string; dismissible?: boolean; variant?: 'banner'; size?: 'sm'; }

/** `<rds-callout>` — slots `title`, `actions`. */
export interface CalloutProps { tone?: Tone; icon?: string; heading?: string; }

/** `<rds-quote>` — slot `avatar`. */
export interface QuoteProps { author?: string; source?: string; cite?: string; size?: 'sm'; }

/** `<rds-card>` — slots `media`, `tags`, `meta`, `actions`. */
export interface CardProps { heading?: string; href?: string; level?: 2 | 3 | 4 | 5 | 6; variant?: 'filled' | 'elevated' | 'tile'; orientation?: 'horizontal'; size?: 'sm'; }

/** `<rds-breadcrumb>` — enfants `<a>` puis `<span>`. */
export interface BreadcrumbProps { label?: string; max?: number; }

/** `<rds-pagination>` — événement `rds-pagination:change` `{ page }`. */
export interface PaginationProps { total: number; page?: number; siblings?: number; href?: string; compact?: boolean; 'no-ends'?: boolean; size?: 'sm'; }

/** `<rds-tabs>` / `<rds-tab-panel>` — événement `rds-tabs:change`. */
export interface TabsProps { variant?: 'pills'; full?: boolean; selected?: number; }
export interface TabPanelProps { label: string; icon?: string; selected?: boolean; disabled?: boolean; }

/** `<rds-accordion>` / `<rds-accordion-item>` — événement `rds-accordion:toggle`. */
export interface AccordionProps { single?: boolean; level?: number; variant?: 'contained'; }
export interface AccordionItemProps { label?: string; icon?: string; open?: boolean; disabled?: boolean; }

/** `Rotomeca.toast(options)` */
export interface ToastOptions { message: string; type?: 'info' | 'success' | 'warning' | 'error'; icon?: string; action?: string; duration?: number; onAction?: (event: Event) => void; }

/** `<rds-fieldset>` — slots `legend`, `helper`, `hint`, `error`, `success`. */
export interface FieldsetProps { legend?: string; required?: boolean; inline?: boolean; state?: FieldState; disabled?: boolean; }

/** `<rds-button-group>` */
export interface ButtonGroupProps { label?: string; attached?: boolean; orientation?: 'horizontal' | 'vertical'; align?: 'end' | 'center' | 'between'; full?: boolean; }

/** `<rds-menu>` / `<rds-menu-item>` — slot `trigger`, `header` ; événement `rds-menu:select`. */
export interface MenuProps { placement?: 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end'; }
export interface MenuItemProps { icon?: string; shortcut?: string; value?: string; danger?: boolean; disabled?: boolean; checkable?: boolean; checked?: boolean; href?: string; }

/** `<rds-stepper>` */
export interface StepperProps { current?: number; steps?: string; total?: number; }

/** `<rds-skip-links>` / `<rds-back-to-top>` */
export interface SkipLinksProps { label?: string; }
export interface BackToTopProps { label?: string; floating?: boolean; threshold?: number; target?: string; }

/** `<rds-dialog>` / `<rds-drawer>` — slots `heading`, `actions` ; `data-close` sur un bouton. */
export interface DialogProps { heading?: string; open?: boolean; size?: 'sm' | 'md' | 'lg' | 'full'; icon?: string; persistent?: boolean; role?: 'alertdialog'; }
export interface DrawerProps extends DialogProps { placement?: 'start' | 'end'; }

/** `<rds-header>` / `<rds-footer>` / `<rds-sidenav>` */
export interface HeaderProps { sticky?: boolean; 'menu-label'?: string; }
export type FooterProps = Record<string, never>;
export interface SideNavProps { heading?: string; label?: string; }

/** `<rds-table>` — enveloppe un `<table>` ; événement `rds-table:sort`. */
export interface TableProps { striped?: boolean; hover?: boolean; bordered?: boolean; compact?: boolean; sticky?: boolean; sortable?: boolean; }

/** `<rds-theme-switcher>` — événement `rds-theme:change` `{ ambiance, mode, theme }`. */
export type Ambiance = 'automne' | 'programmation';
export type ThemeMode = 'light' | 'dark' | 'system';
/** Identifiant posé sur `<html data-theme>`. */
export type ThemeId = 'light' | 'dark' | 'code' | 'code-dark';
export interface ThemeSwitcherProps { label?: string; layout?: 'inline' | 'stacked'; full?: boolean; 'icon-only'?: boolean; 'hide-labels'?: boolean; 'hide-ambiance'?: boolean; 'hide-mode'?: boolean; size?: 'lg'; default?: ThemeMode; 'default-ambiance'?: Ambiance; 'no-apply'?: boolean; }

declare global {
  interface Window {
    Rotomeca: {
      version: string;
      registerIcons(icons: Record<string, string>): void;
      toast(options: string | ToastOptions): HTMLElement;
      setTheme(theme: ThemeMode | Ambiance | { ambiance?: Ambiance; mode?: ThemeMode }): ThemeId;
      tags: Record<string, string>;
      [component: string]: unknown;
    };
  }
}
