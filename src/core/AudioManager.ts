import { GameConfig, type AudioKey } from '../config/GameConfig';

/**
 * Native Web Audio API manager featuring:
 * - Master BiquadFilterNode (low-pass) for real-time muffled congestion effects.
 * - Automatic optional custom audio clip loading from public/audio/.
 * - Built-in procedural synth fallbacks so every sound works out of the box.
 */
export class AudioManager {
  private ctx: AudioContext | null = null;
  private lowpassFilter: BiquadFilterNode | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private readonly customBuffers = new Map<AudioKey, AudioBuffer>();
  private customAssetsAttempted = false;
  private muted: boolean;

  constructor(initiallyMuted = false) {
    this.muted = initiallyMuted;
  }

  /**
   * Unlocks/resumes Web Audio on the first user gesture (e.g. PLAY tap on iOS Safari).
   */
  public unlock(): void {
    if (typeof window === 'undefined') return;
    const AudioCtxCtor =
      window.AudioContext ??
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtxCtor) return;

    if (!this.ctx) {
      this.ctx = new AudioCtxCtor();
      this.lowpassFilter = this.ctx.createBiquadFilter();
      this.lowpassFilter.type = 'lowpass';
      this.lowpassFilter.frequency.value = GameConfig.AUDIO_FILTER_CLEAR_HZ;
      this.lowpassFilter.Q.value = 1.2;

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : GameConfig.AUDIO_MASTER_GAIN;

      this.lowpassFilter.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);

      this.noiseBuffer = this.createWhiteNoiseBuffer(this.ctx, 1.0);
    }

    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    if (!this.customAssetsAttempted) {
      this.customAssetsAttempted = true;
      void this.preloadCustomClips();
    }
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(
        muted ? 0 : GameConfig.AUDIO_MASTER_GAIN,
        this.ctx.currentTime,
        0.03
      );
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  /**
   * Adjusts the master low-pass filter cutoff smoothly based on congestion intensity (0..1).
   * 0 = clear breathing (20kHz), 1 = heavily congested muffled audio (620Hz).
   */
  public setCongestionLevel(intensity: number): void {
    if (!this.lowpassFilter || !this.ctx) return;
    const clamped = Math.max(0, Math.min(1, intensity));
    // Logarithmic interpolation sounds much more natural to human hearing
    const minHz = GameConfig.AUDIO_FILTER_CONGESTED_HZ;
    const maxHz = GameConfig.AUDIO_FILTER_CLEAR_HZ;
    const targetHz = maxHz * Math.pow(minHz / maxHz, clamped);
    this.lowpassFilter.frequency.setTargetAtTime(
      targetHz,
      this.ctx.currentTime,
      GameConfig.AUDIO_FILTER_RAMP_TIME
    );
  }

  public play(key: AudioKey): void {
    if (this.muted || !this.ctx || !this.lowpassFilter) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const custom = this.customBuffers.get(key);
    if (custom) {
      const src = this.ctx.createBufferSource();
      src.buffer = custom;
      src.connect(this.lowpassFilter);
      src.start();
      return;
    }

    this.playSynthFallback(key);
  }

  private async preloadCustomClips(): Promise<void> {
    if (!this.ctx || typeof fetch === 'undefined') return;
    const entries = Object.entries(GameConfig.AUDIO_ASSETS) as [AudioKey, string][];

    await Promise.all(
      entries.map(async ([key, url]) => {
        try {
          const response = await fetch(url);
          if (!response.ok) return;
          const contentType = response.headers.get('content-type') ?? '';
          if (contentType.includes('text/html')) return;
          const arrayBuffer = await response.arrayBuffer();
          if (!this.ctx || arrayBuffer.byteLength < 64) return;
          const decoded = await this.ctx.decodeAudioData(arrayBuffer);
          this.customBuffers.set(key, decoded);
        } catch {
          // Silently keep procedural fallback when custom clip is absent
        }
      })
    );
  }

  private createWhiteNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  private playSynthFallback(key: AudioKey): void {
    if (!this.ctx || !this.lowpassFilter) return;
    const now = this.ctx.currentTime;

    switch (key) {
      case 'spray':
        // Crisp "psst!" high-passed noise burst + refreshing menthol shimmer
        this.playFilteredNoise(now, 0.14, 3400, 'highpass', 0.42);
        this.playTone(now + 0.02, 0.14, 880, 1420, 'sine', 0.12);
        break;

      case 'sniff':
        // Quick nasal inhale sweep
        this.playFilteredNoise(now, 0.18, 1800, 'bandpass', 0.35);
        this.playTone(now, 0.16, 320, 620, 'triangle', 0.14);
        break;

      case 'sneeze':
        // Dramatic "ah... CHOO!"
        this.playTone(now, 0.1, 420, 640, 'sawtooth', 0.14);
        this.playFilteredNoise(now + 0.11, 0.28, 1200, 'bandpass', 0.65);
        this.playTone(now + 0.11, 0.24, 310, 95, 'sawtooth', 0.26);
        break;

      case 'sorryBabe':
        // Playful two-syllable vocal-like chime cadence
        this.playTone(now, 0.11, 440, 390, 'triangle', 0.22);
        this.playTone(now + 0.12, 0.16, 330, 260, 'triangle', 0.24);
        break;

      case 'rattle':
        // Empty plastic bottle rattle clicks
        this.playFilteredNoise(now, 0.045, 2600, 'bandpass', 0.32);
        this.playFilteredNoise(now + 0.055, 0.045, 3100, 'bandpass', 0.26);
        this.playTone(now, 0.05, 760, 520, 'square', 0.08);
        break;

      case 'salineSqueak':
        // Sad comedic rubber squeak
        this.playTone(now, 0.09, 980, 1340, 'sine', 0.18);
        this.playTone(now + 0.09, 0.18, 860, 420, 'sine', 0.16);
        break;

      case 'jump':
        this.playTone(now, 0.13, 260, 540, 'sine', 0.18);
        break;

      case 'dash':
        // Double-Nostril invincible menthol jet whoosh
        this.playFilteredNoise(now, 0.32, 2200, 'bandpass', 0.5);
        this.playTone(now, 0.28, 360, 1180, 'sawtooth', 0.18);
        break;

      case 'pickup':
        this.playTone(now, 0.08, 523, 659, 'triangle', 0.2);
        this.playTone(now + 0.08, 0.12, 659, 880, 'triangle', 0.2);
        break;

      case 'goldenTissue':
        this.playTone(now, 0.07, 784, 1046, 'sine', 0.2);
        this.playTone(now + 0.07, 0.11, 1046, 1568, 'sine', 0.18);
        break;

      case 'tea':
        this.playTone(now, 0.12, 440, 554, 'sine', 0.2);
        this.playTone(now + 0.11, 0.18, 554, 659, 'sine', 0.2);
        break;

      case 'muconasalPlus':
        this.playTone(now, 0.08, 523, 784, 'triangle', 0.22);
        this.playTone(now + 0.08, 0.09, 784, 1046, 'triangle', 0.22);
        this.playTone(now + 0.17, 0.2, 1046, 1568, 'sine', 0.24);
        break;

      case 'hit':
        this.playTone(now, 0.18, 190, 75, 'sawtooth', 0.3);
        this.playFilteredNoise(now, 0.12, 650, 'lowpass', 0.3);
        break;

      case 'gameOver':
        this.playTone(now, 0.16, 360, 290, 'triangle', 0.24);
        this.playTone(now + 0.18, 0.18, 290, 210, 'triangle', 0.24);
        this.playTone(now + 0.38, 0.32, 210, 120, 'sine', 0.26);
        break;

      case 'bark':
        // Playful cheerful double dog bark
        this.playTone(now, 0.08, 420, 620, 'triangle', 0.2);
        this.playTone(now + 0.05, 0.07, 560, 310, 'sawtooth', 0.12);
        this.playTone(now + 0.14, 0.08, 460, 680, 'triangle', 0.18);
        break;

      case 'levelComplete':
        // Triumphant major chord arpeggio fanfare
        this.playTone(now, 0.1, 523, 523, 'triangle', 0.22);
        this.playTone(now + 0.1, 0.1, 659, 659, 'triangle', 0.22);
        this.playTone(now + 0.2, 0.12, 784, 784, 'triangle', 0.24);
        this.playTone(now + 0.32, 0.32, 1046, 1046, 'sine', 0.26);
        break;

      case 'f1Zoom':
        // High-revving Formula 1 V6 hybrid flyby + turbo whoosh
        this.playTone(now, 0.22, 220, 880, 'sawtooth', 0.18);
        this.playTone(now + 0.22, 0.2, 880, 520, 'sawtooth', 0.14);
        this.playFilteredNoise(now, 0.34, 2400, 'bandpass', 0.32);
        break;
    }
  }

  private playTone(
    startTime: number,
    duration: number,
    startHz: number,
    endHz: number,
    type: OscillatorType,
    volume: number
  ): void {
    if (!this.ctx || !this.lowpassFilter) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(startHz, startTime);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, endHz), startTime + duration);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    osc.connect(gain);
    gain.connect(this.lowpassFilter);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playFilteredNoise(
    startTime: number,
    duration: number,
    freqHz: number,
    filterType: BiquadFilterType,
    volume: number
  ): void {
    if (!this.ctx || !this.lowpassFilter || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freqHz, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.linearRampToValueAtTime(volume, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.lowpassFilter);
    src.start(startTime);
    src.stop(startTime + duration + 0.02);
  }
}
