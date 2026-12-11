import type { AppActions } from '../application/AppActions';
import { CourseVisual } from './CourseVisual';
import { RallyVisual } from './RallyVisual';
import { sceneBackground } from './sceneStyle';
import { h, setFlag, setText } from './dom';
import { APP_LABELS } from './Labels';
import type { View } from './View';
import type { AnnounceViewModel, RallyAnnounceViewModel } from './viewModels';

/**
 * Annonce du prochain circuit (ou rallye) en plein écran : un calque `dialog` modal par-dessus l'application.
 * Se ferme au clic n'importe où, par le bouton, avec Échap, ou automatiquement (voir `DrawController`).
 */
export class AnnounceOverlay implements View<AnnounceViewModel | null> {
  readonly element: HTMLElement;
  private readonly visual = new CourseVisual({ loading: 'eager', centerLine: true });
  private readonly rallyVisual = new RallyVisual({ loading: 'eager', emblem: true });
  private readonly kicker = h('p', { class: 'label mk-announce__kicker' }, APP_LABELS.stageResult);
  private readonly name = h('h2', { class: 'display mk-announce__name' });
  private readonly stopList = h('ol', { class: 'mk-announce__stops' });
  private readonly cupBadge = h('rds-badge', { tone: 'brand', appearance: 'bold' });
  private readonly newBadge = h('rds-badge', { tone: 'success', appearance: 'bold' }, APP_LABELS.newBadge);
  private readonly closeButton = h('rds-secondary-button', { 'icon-before': 'check' }, APP_LABELS.announceClose);
  private open = false;
  private returnFocusTo: HTMLElement | null = null;
  private enteredFullscreen = false;

  /** `findDrawButton` désigne le bouton « Tirer » visible, qui reprend le focus à la fermeture. */
  constructor(
    actions: AppActions,
    private readonly findDrawButton: () => HTMLElement | null,
  ) {
    const scene = h('div', { class: 'mk-announce__scene', 'aria-hidden': 'true' }, this.visual.element, this.rallyVisual.element);
    const badges = h('div', { class: 'mk-announce__badges' }, this.cupBadge, this.newBadge);
    const hint = h(
      'span',
      { class: 'caption mk-announce__hint' },
      h('span', { class: 'mk-announce__hint-touch' }, APP_LABELS.announceHintTouch),
      h('span', { class: 'mk-announce__hint-click' }, APP_LABELS.announceHintClick),
    );
    const text = h(
      'div',
      { class: 'mk-announce__text' },
      this.kicker,
      this.name,
      badges,
      this.stopList,
      h('div', { class: 'mk-announce__actions' }, this.closeButton, hint),
    );
    this.element = h(
      'section',
      { class: 'mk-announce', role: 'dialog', 'aria-modal': 'true', 'aria-label': APP_LABELS.stageResult, hidden: true },
      scene,
      h('div', { class: 'mk-announce__shade', 'aria-hidden': 'true' }),
      text,
    );

    this.element.addEventListener('click', () => actions.closeAnnounce());
    document.addEventListener('keydown', (event) => {
      if (this.open && event.key === 'Escape') actions.closeAnnounce();
    });
    // Sortir du plein écran natif (Échap) ne doit pas laisser l'annonce à moitié ouverte : on la ferme aussi.
    document.addEventListener('fullscreenchange', () => {
      if (this.open && document.fullscreenElement === null && this.enteredFullscreen) actions.closeAnnounce();
    });
  }

  render(model: AnnounceViewModel | null): void {
    if (model === null) {
      this.close();
      return;
    }
    const isRally = model.kind === 'rally';
    this.element.classList.toggle('mk-announce--rally', isRally);
    setFlag(this.visual.element, 'hidden', isRally);
    setFlag(this.rallyVisual.element, 'hidden', !isRally);
    setFlag(this.stopList, 'hidden', !isRally);
    setText(this.kicker, isRally ? APP_LABELS.rallyAnnounceKicker : APP_LABELS.stageResult);
    setText(this.name, model.name);
    setText(this.cupBadge, isRally ? model.badge : model.cup);
    setFlag(this.newBadge, 'hidden', !model.isNew);
    if (model.kind === 'rally') {
      this.rallyVisual.show(model.rally);
      this.renderStops(model);
    } else {
      this.visual.show(model.course);
    }
    if (!this.open) this.show();
  }

  private renderStops({ stops }: RallyAnnounceViewModel): void {
    this.stopList.replaceChildren(
      ...stops.map((stop) =>
        h(
          'li',
          { class: 'mk-announce__stop' },
          h('span', {
            class: 'mk-announce__stop-thumb',
            'aria-hidden': 'true',
            ...(stop.scene ? { style: `background: ${sceneBackground(stop.scene)}` } : {}),
          }),
          h('span', { class: 'caption mk-announce__stop-label' }, stop.label),
          h('span', { class: 'label' }, stop.name),
        ),
      ),
    );
  }

  private show(): void {
    this.open = true;
    this.returnFocusTo = document.activeElement instanceof HTMLElement && document.activeElement !== document.body
      ? document.activeElement
      : null;
    this.element.hidden = false;
    // Relance les animations d'entrée à chaque annonce.
    this.element.classList.remove('is-playing');
    void this.element.offsetWidth;
    this.element.classList.add('is-playing');
    this.closeButton.focus();
    this.enterFullscreen();
  }

  private close(): void {
    if (!this.open) return;
    this.open = false;
    this.element.hidden = true;
    this.element.classList.remove('is-playing');
    this.leaveFullscreen();
    (this.findDrawButton() ?? this.returnFocusTo)?.focus();
    this.returnFocusTo = null;
  }

  /**
   * Plein écran natif, seulement si l'utilisateur vient d'agir (le clic sur « Tirer ») : un tirage
   * déclenché par une secousse n'a pas de geste, et le navigateur refuserait de toute façon.
   */
  private enterFullscreen(): void {
    this.enteredFullscreen = false;
    if (!document.fullscreenEnabled || !navigator.userActivation?.isActive) return;
    this.element.requestFullscreen().then(
      () => {
        this.enteredFullscreen = true;
      },
      () => undefined,
    );
  }

  private leaveFullscreen(): void {
    const wasFullscreen = this.enteredFullscreen;
    this.enteredFullscreen = false;
    if (wasFullscreen && document.fullscreenElement === this.element) void document.exitFullscreen().catch(() => undefined);
  }
}
