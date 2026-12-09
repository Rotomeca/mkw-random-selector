import type { SoundPlayer } from '../application/ports';

const TICK_BASE_HZ = 1100;
const TICK_DROP_HZ = 380;
const FANFARE_NOTES_HZ: readonly number[] = [523.25, 659.25, 783.99, 1046.5];
const FANFARE_STEP_S = 0.09;
const FADE_OUT_S = 0.2;
/** Avance sur le « ting » quand seule l'arrivée est jouée (roulette muette). */
const ARRIVAL_LEAD_S = 0.15;
/** Instant où le « ting » démarre dans `roulette.mp3` (mesuré : silence jusqu'à 5,88 s, attaque à 5,90 s). */
const SAMPLE_TING_AT_S = 5.9;
/**
 * Instants (ms) des clics de `roulette.mp3`, mesurés : un clic toutes les 100 ms jusqu'à 3,1 s,
 * puis toutes les 300 ms jusqu'à 5,4 s, puis le « ting » à 5,9 s (cible). Les étapes de la roulette
 * suivent ces instants pour que chaque saut à l'écran tombe sur un clic.
 */
const SAMPLE_TIMELINE_MS: readonly number[] = [
  ...Array.from({ length: 31 }, (_, index) => 100 + index * 100),
  ...Array.from({ length: 8 }, (_, index) => 3300 + index * 300),
  5900,
];

type AudioContextConstructor = typeof AudioContext;

function audioContextConstructor(): AudioContextConstructor | null {
  const legacy = (window as unknown as { webkitAudioContext?: AudioContextConstructor }).webkitAudioContext;
  return window.AudioContext ?? legacy ?? null;
}

/**
 * Sons de la roulette avec Web Audio. Si le fichier fourni (`officiel/roulette.mp3`, optionnel) se
 * charge, il joue pendant la roulette ; sinon, sons originaux synthétisés (un clic par étape).
 * Dans tous les cas, l'arrivée est une courte fanfare synthétisée.
 */
export class WebAudioSoundPlayer implements SoundPlayer {
  private context: AudioContext | null = null;
  private sample: AudioBuffer | null = null;
  private running: { source: AudioBufferSourceNode; gain: GainNode } | null = null;

  constructor(private readonly sampleUrl: string) {
    void this.loadSample();
  }

  unlock(): void {
    const context = this.ensureContext();
    if (!context) return;
    if (context.state === 'suspended') void context.resume().catch(() => undefined);
  }

  rouletteTimeline(): readonly number[] | null {
    return this.sample ? SAMPLE_TIMELINE_MS : null;
  }

  /**
   * On démarre le fichier assez tard pour que son « ting » (`SAMPLE_TING_AT_S`) tombe à l'arrivée
   * (ou depuis son début si la roulette dure plus longtemps que ce qui précède le « ting »).
   */
  startRoulette(durationMs: number): void {
    this.stopRoulette();
    this.playSample(Math.max(0, SAMPLE_TING_AT_S - durationMs / 1000));
  }

  tick(progress: number): void {
    // Le fichier joue déjà : pas de clic synthétisé par-dessus.
    if (this.running) return;
    const context = this.ensureContext();
    if (!context) return;
    const now = context.currentTime;
    this.beep(context, 'triangle', TICK_BASE_HZ - TICK_DROP_HZ * progress, now, 0.09, 0.004, 0.05, 0.06);
  }

  stopRoulette(): void {
    const { running, context } = { running: this.running, context: this.context };
    if (!running || !context) return;
    this.running = null;
    const now = context.currentTime;
    running.gain.gain.setValueAtTime(running.gain.gain.value, now);
    running.gain.gain.linearRampToValueAtTime(0, now + FADE_OUT_S);
    running.source.stop(now + FADE_OUT_S);
  }

  /** Le fichier se termine de lui-même sur son « ting » ; sans lui, petite fanfare synthétisée. */
  arrival(): void {
    if (this.running) {
      this.running = null;
      return;
    }
    // Pas de roulette sonore (mouvement réduit) : on joue seulement la fin du fichier.
    if (this.sample) {
      this.playSample(Math.max(0, SAMPLE_TING_AT_S - ARRIVAL_LEAD_S));
      this.running = null;
      return;
    }
    const context = this.ensureContext();
    if (!context) return;
    FANFARE_NOTES_HZ.forEach((frequency, index) => {
      const last = index === FANFARE_NOTES_HZ.length - 1;
      const start = context.currentTime + index * FANFARE_STEP_S;
      this.beep(context, last ? 'triangle' : 'sine', frequency, start, 0.12, 0.01, last ? 0.5 : 0.22, 0.55);
    });
  }

  preview(): void {
    this.tick(0.5);
  }

  private playSample(offsetS: number): void {
    const context = this.context;
    if (!context || !this.sample) return;
    const source = context.createBufferSource();
    const gain = context.createGain();
    source.buffer = this.sample;
    source.connect(gain);
    gain.connect(context.destination);
    source.start(0, offsetS);
    this.running = { source, gain };
  }

  private ensureContext(): AudioContext | null {
    if (this.context) return this.context;
    try {
      const Context = audioContextConstructor();
      this.context = Context ? new Context() : null;
    } catch {
      this.context = null;
    }
    return this.context;
  }

  /** Charge le fichier au démarrage ; un contexte hors ligne décode sans attendre de geste de l'utilisateur. */
  private async loadSample(): Promise<void> {
    try {
      const response = await fetch(this.sampleUrl);
      if (!response.ok) {
        console.info(`Son de roulette absent (${response.status}) : sons synthétisés.`);
        return;
      }
      const decoder = new OfflineAudioContext(2, 1, 44100);
      this.sample = await decoder.decodeAudioData(await response.arrayBuffer());
    } catch (error) {
      // Fichier absent ou illisible : on reste sur les sons synthétisés.
      console.info('Son de roulette illisible : sons synthétisés.', error);
    }
  }

  private beep(
    context: AudioContext,
    type: OscillatorType,
    frequency: number,
    start: number,
    peak: number,
    attack: number,
    release: number,
    stopAfter: number,
  ): void {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + release);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + stopAfter);
  }
}
