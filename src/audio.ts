import type { AudioSettings } from './types';

export type SfxKey =
  | 'dig'
  | 'tile_dug'
  | 'pickup'
  | 'deposit'
  | 'build'
  | 'craft_tick'
  | 'craft_done'
  | 'decor_place'
  | 'breed'
  | 'ruin'
  | 'season'
  | 'click'
  | 'cancel'
  | 'error'
  | 'squeak'
  | 'feed'
  | 'water'
  | 'garden_harvest';

export type AudioMode = 'title' | 'playing';

export interface ResolvedGameSettings {
  muted: boolean;
  volume: number;
  bgmEnabled: boolean;
  bgmVolume: number;
  ambienceEnabled: boolean;
  ambienceVolume: number;
  sfxEnabled: boolean;
  sfxVolume: number;
  uiSfxEnabled: boolean;
  uiSfxVolume: number;
  titleDynamicBg: boolean;
  animationsEnabled: boolean;
}

const UI_SFX_KEYS = new Set<SfxKey>(['click', 'cancel', 'error']);

function clamp01(value: unknown, fallback: number): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(0, Math.min(1, n));
}

/**
 * Cozy Web Audio API synthesizer + title/underground ambience & BGM engine.
 * Preserves full backward compatibility with legacy AudioSettings saves.
 */
class CozyAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private uiSfxGain: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private bgmTitleEl: HTMLAudioElement | null = null;
  private bgmBurrowEl: HTMLAudioElement | null = null;

  private mode: AudioMode = 'title';
  private documentHidden = false;
  private ambienceStarted = false;
  private ambienceTimer: number | null = null;
  private unlocked = false;

  private settings: ResolvedGameSettings = {
    muted: false,
    volume: 0.78,
    bgmEnabled: true,
    bgmVolume: 0.68,
    ambienceEnabled: true,
    ambienceVolume: 0.62,
    sfxEnabled: true,
    sfxVolume: 0.78,
    uiSfxEnabled: true,
    uiSfxVolume: 0.75,
    titleDynamicBg: true,
    animationsEnabled: true,
  };

  private lastPlayed = new Map<SfxKey, number>();

  public getSettings(): ResolvedGameSettings {
    return { ...this.settings };
  }

  public applySettings(partial: Partial<AudioSettings>): void {
    const next: ResolvedGameSettings = {
      ...this.settings,
      muted: typeof partial.muted === 'boolean' ? partial.muted : this.settings.muted,
      volume: clamp01(partial.volume, this.settings.volume),
      bgmEnabled:
        typeof partial.bgmEnabled === 'boolean' ? partial.bgmEnabled : this.settings.bgmEnabled,
      bgmVolume: clamp01(partial.bgmVolume, this.settings.bgmVolume),
      ambienceEnabled:
        typeof partial.ambienceEnabled === 'boolean'
          ? partial.ambienceEnabled
          : this.settings.ambienceEnabled,
      ambienceVolume: clamp01(partial.ambienceVolume, this.settings.ambienceVolume),
      sfxEnabled:
        typeof partial.sfxEnabled === 'boolean' ? partial.sfxEnabled : this.settings.sfxEnabled,
      sfxVolume: clamp01(partial.sfxVolume, this.settings.sfxVolume),
      uiSfxEnabled:
        typeof partial.uiSfxEnabled === 'boolean'
          ? partial.uiSfxEnabled
          : this.settings.uiSfxEnabled,
      uiSfxVolume: clamp01(partial.uiSfxVolume, this.settings.uiSfxVolume),
      titleDynamicBg:
        typeof partial.titleDynamicBg === 'boolean'
          ? partial.titleDynamicBg
          : this.settings.titleDynamicBg,
      animationsEnabled:
        typeof partial.animationsEnabled === 'boolean'
          ? partial.animationsEnabled
          : this.settings.animationsEnabled,
    };
    this.settings = next;
    this.syncGains();
  }

  public setMode(mode: AudioMode): void {
    if (this.mode === mode) return;
    this.mode = mode;
    this.syncGains();
  }

  public setDocumentHidden(hidden: boolean): void {
    this.documentHidden = hidden;
    if (this.ctx) {
      if (hidden && this.ctx.state === 'running') {
        this.ctx.suspend().catch(() => {});
      } else if (!hidden && this.unlocked && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
    }
    this.syncGains();
  }

  public isMuted(): boolean {
    return this.settings.muted;
  }

  public toggleMute(): boolean {
    this.settings.muted = !this.settings.muted;
    this.syncGains();
    return this.settings.muted;
  }

  public setVolume(v: number): void {
    this.settings.volume = clamp01(v, this.settings.volume);
    if (this.settings.volume > 0 && this.settings.muted) {
      this.settings.muted = false;
    }
    this.syncGains();
  }

  public setBgmVolume(v: number): void {
    this.settings.bgmVolume = clamp01(v, this.settings.bgmVolume);
    if (this.settings.bgmVolume > 0 && this.settings.muted) {
      this.settings.muted = false;
    }
    this.syncGains();
  }

  public setBgmEnabled(enabled: boolean): void {
    this.settings.bgmEnabled = enabled;
    this.syncGains();
  }

  public setAmbienceVolume(v: number): void {
    this.settings.ambienceVolume = clamp01(v, this.settings.ambienceVolume);
    this.syncGains();
  }

  public setAmbienceEnabled(enabled: boolean): void {
    this.settings.ambienceEnabled = enabled;
    this.syncGains();
  }

  public setSfxVolume(v: number): void {
    this.settings.sfxVolume = clamp01(v, this.settings.sfxVolume);
    this.syncGains();
  }

  public setSfxEnabled(enabled: boolean): void {
    this.settings.sfxEnabled = enabled;
    this.syncGains();
  }

  public setUiSfxVolume(v: number): void {
    this.settings.uiSfxVolume = clamp01(v, this.settings.uiSfxVolume);
    this.syncGains();
  }

  public setUiSfxEnabled(enabled: boolean): void {
    this.settings.uiSfxEnabled = enabled;
    this.syncGains();
  }

  public setTitleDynamicBg(enabled: boolean): void {
    this.settings.titleDynamicBg = enabled;
  }

  public setAnimationsEnabled(enabled: boolean): void {
    this.settings.animationsEnabled = enabled;
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        try {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.sfxGain = this.ctx.createGain();
          this.uiSfxGain = this.ctx.createGain();
          this.ambienceGain = this.ctx.createGain();

          this.sfxGain.connect(this.masterGain);
          this.uiSfxGain.connect(this.masterGain);
          this.ambienceGain.connect(this.masterGain);
          this.masterGain.connect(this.ctx.destination);

          this.noiseBuffer = this.createSoftNoiseBuffer(this.ctx, 2.5);
          this.startAmbienceLoop();
        } catch {
          this.ctx = null;
        }
      }
    }

    if (this.ctx && this.ctx.state === 'suspended' && !this.documentHidden) {
      this.ctx.resume().catch(() => {});
    }

    if (!this.unlocked) {
      this.unlocked = true;
      try {
        this.bgmTitleEl = new Audio('assets/audio/bgm_title.mp3');
        this.bgmTitleEl.loop = true;
        this.bgmTitleEl.preload = 'auto';
      } catch {
        this.bgmTitleEl = null;
      }
      try {
        this.bgmBurrowEl = new Audio('assets/audio/bgm_burrow.mp3');
        this.bgmBurrowEl.loop = true;
        this.bgmBurrowEl.preload = 'none';
      } catch {
        this.bgmBurrowEl = null;
      }
    }

    this.syncGains();
  }

  private syncGains(): void {
    const activeVol = this.settings.muted || this.documentHidden ? 0 : this.settings.volume;
    const now = this.ctx?.currentTime ?? 0;

    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(activeVol, now, 0.04);
    }
    if (this.sfxGain && this.ctx) {
      const sfxLevel = this.settings.sfxEnabled ? this.settings.sfxVolume : 0;
      this.sfxGain.gain.setTargetAtTime(sfxLevel, now, 0.03);
    }
    if (this.uiSfxGain && this.ctx) {
      const uiLevel = this.settings.uiSfxEnabled ? this.settings.uiSfxVolume : 0;
      this.uiSfxGain.gain.setTargetAtTime(uiLevel, now, 0.03);
    }
    if (this.ambienceGain && this.ctx) {
      const ambLevel = this.settings.ambienceEnabled ? this.settings.ambienceVolume : 0;
      this.ambienceGain.gain.setTargetAtTime(ambLevel, now, 0.08);
    }

    const wantAnyBgm =
      this.unlocked &&
      !this.documentHidden &&
      !this.settings.muted &&
      this.settings.bgmEnabled &&
      activeVol * this.settings.bgmVolume > 0.01;

    this.syncAudioElement(
      this.bgmTitleEl,
      wantAnyBgm && this.mode === 'title',
      activeVol * this.settings.bgmVolume * 0.34
    );
    this.syncAudioElement(
      this.bgmBurrowEl,
      wantAnyBgm && this.mode === 'playing',
      activeVol * this.settings.bgmVolume * 0.24
    );
  }

  private syncAudioElement(el: HTMLAudioElement | null, shouldPlay: boolean, volume: number): void {
    if (!el) return;
    el.volume = Math.max(0, Math.min(1, volume));
    try {
      if (shouldPlay && el.paused) {
        const p = el.play();
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } else if (!shouldPlay && !el.paused) {
        el.pause();
      }
    } catch {
      // Ignore audio device errors
    }
  }

  private createSoftNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.95 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.018) * 1.4));
    }
    return buffer;
  }

  private startAmbienceLoop(): void {
    if (this.ambienceStarted || !this.ctx || !this.ambienceGain || !this.noiseBuffer) return;
    this.ambienceStarted = true;

    const ctx = this.ctx;

    // Soft subterranean breeze / meadow air bed
    const bedSrc = ctx.createBufferSource();
    bedSrc.buffer = this.noiseBuffer;
    bedSrc.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 195;
    lp.Q.value = 0.7;

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = 0.11;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 55;
    lfo.connect(lfoGain);
    lfoGain.connect(lp.frequency);
    lfo.start();

    const bedGain = ctx.createGain();
    bedGain.gain.value = 0.14;

    bedSrc.connect(lp);
    lp.connect(bedGain);
    bedGain.connect(this.ambienceGain);
    bedSrc.start();

    const scheduleNextEvent = () => {
      const delayMs =
        this.mode === 'title' ? 4200 + Math.random() * 5200 : 3400 + Math.random() * 4800;
      this.ambienceTimer = window.setTimeout(() => {
        if (
          this.ctx &&
          this.ctx.state === 'running' &&
          !this.documentHidden &&
          !this.settings.muted &&
          this.settings.ambienceEnabled &&
          this.settings.ambienceVolume > 0.02
        ) {
          if (this.mode === 'title') {
            const roll = Math.random();
            if (roll < 0.28) {
              this.playCaveWaterDrop();
            } else if (roll < 0.54) {
              this.playLeafRustle();
            } else if (roll < 0.78) {
              this.playTitleNibble();
            } else {
              this.playTitleSoftSqueak();
            }
          } else {
            if (Math.random() < 0.62) {
              this.playCaveWaterDrop();
            } else {
              this.playCavePebble();
            }
          }
        }
        scheduleNextEvent();
      }, delayMs);
    };
    scheduleNextEvent();
  }

  private playCaveWaterDrop(): void {
    if (!this.ctx || !this.ambienceGain) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const baseFreq = 760 + Math.random() * 440;

    const echoes = [
      { delay: 0, gain: 0.052, pitch: 1 },
      { delay: 0.24, gain: 0.02, pitch: 0.98 },
    ];
    for (const e of echoes) {
      const t0 = now + e.delay;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq * e.pitch, t0);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.72 * e.pitch, t0 + 0.068);

      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(e.gain, t0 + 0.009);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.11);

      osc.connect(g);
      g.connect(this.ambienceGain);
      osc.start(t0);
      osc.stop(t0 + 0.13);
    }
  }

  private playLeafRustle(): void {
    if (!this.ctx || !this.ambienceGain || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450 + Math.random() * 450, now);
    bp.frequency.exponentialRampToValueAtTime(920, now + 0.65);
    bp.Q.value = 1.6;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.036, now + 0.22);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);

    src.connect(bp);
    bp.connect(g);
    g.connect(this.ambienceGain);
    src.start(now, Math.random() * 1.1, 0.76);
  }

  private playTitleNibble(): void {
    if (!this.ctx || !this.ambienceGain || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const nibbles = 2 + Math.floor(Math.random() * 2);
    for (let i = 0; i < nibbles; i++) {
      const t0 = now + i * (0.085 + Math.random() * 0.035);
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1950 + i * 260;
      bp.Q.value = 2.6;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.042, t0 + 0.007);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.045);

      src.connect(bp);
      bp.connect(g);
      g.connect(this.ambienceGain);
      src.start(t0, Math.random() * 1.2, 0.06);
    }
  }

  private playTitleSoftSqueak(): void {
    if (!this.ctx || !this.ambienceGain) return;
    const ctx = this.ctx;
    const t0 = ctx.currentTime;
    const pitchScale = 0.96 + Math.random() * 0.16;
    const osc = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1260 * pitchScale, t0);
    osc.frequency.exponentialRampToValueAtTime(1820 * pitchScale, t0 + 0.042);
    osc.frequency.exponentialRampToValueAtTime(1440 * pitchScale, t0 + 0.085);

    lp.type = 'lowpass';
    lp.frequency.value = 2800;

    g.gain.setValueAtTime(0.0001, t0);
    g.gain.linearRampToValueAtTime(0.045, t0 + 0.014);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.09);

    osc.connect(lp);
    lp.connect(g);
    g.connect(this.ambienceGain);
    osc.start(t0);
    osc.stop(t0 + 0.11);
  }

  private playCavePebble(): void {
    if (!this.ctx || !this.ambienceGain || !this.noiseBuffer) return;
    const ctx = this.ctx;
    const now = ctx.currentTime;
    const count = 2 + Math.floor(Math.random() * 2);

    for (let i = 0; i < count; i++) {
      const t0 = now + i * (0.075 + Math.random() * 0.06);
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 650 + Math.random() * 600;
      bp.Q.value = 2.4;

      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.045 / (i + 1), t0 + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.055);

      src.connect(bp);
      bp.connect(g);
      g.connect(this.ambienceGain);
      src.start(t0, Math.random() * 1.4, 0.07);
    }
  }

  public play(key: SfxKey): void {
    if (!this.unlocked || this.settings.muted || this.documentHidden) return;
    const isUi = UI_SFX_KEYS.has(key);
    if (isUi) {
      if (!this.settings.uiSfxEnabled || this.settings.uiSfxVolume <= 0.005) return;
    } else {
      if (!this.settings.sfxEnabled || this.settings.sfxVolume <= 0.005) return;
    }
    const targetBus = isUi ? this.uiSfxGain : this.sfxGain;
    if (!this.ctx || !targetBus) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }

    const nowMs = performance.now();
    const minGap =
      key === 'dig'
        ? 120
        : key === 'craft_tick'
        ? 220
        : key === 'water'
        ? 260
        : key === 'pickup'
        ? 85
        : key === 'squeak'
        ? 110
        : 45;
    if (nowMs - (this.lastPlayed.get(key) ?? 0) < minGap) return;
    this.lastPlayed.set(key, nowMs);

    const ctx = this.ctx;
    const t = ctx.currentTime;

    switch (key) {
      case 'dig':
        this.synthDig(ctx, t, false, targetBus);
        break;
      case 'tile_dug':
        this.synthDig(ctx, t, true, targetBus);
        break;
      case 'pickup':
        this.synthPluck(ctx, t, 640 + Math.random() * 80, 0.14, 0.09, targetBus);
        break;
      case 'deposit':
        this.synthPluck(ctx, t, 587.33, 0.15, 0.1, targetBus);
        this.synthPluck(ctx, t + 0.075, 880, 0.16, 0.13, targetBus);
        break;
      case 'build':
        this.synthChimeChord(ctx, t, [523.25, 659.25, 783.99, 1046.5], 0.065, 0.15, 0.28, targetBus);
        break;
      case 'craft_tick':
        this.synthPluck(ctx, t, 410 + Math.random() * 70, 0.09, 0.055, targetBus);
        this.synthPluck(ctx, t + 0.055, 560 + Math.random() * 60, 0.065, 0.045, targetBus);
        break;
      case 'craft_done':
        this.synthChimeChord(ctx, t, [587.33, 739.99, 880, 1174.66], 0.055, 0.13, 0.3, targetBus);
        break;
      case 'decor_place':
        this.synthPluck(ctx, t, 310, 0.13, 0.075, targetBus);
        this.synthChimeChord(ctx, t + 0.045, [659.25, 987.77], 0.05, 0.11, 0.22, targetBus);
        break;
      case 'water':
        this.synthPluck(ctx, t, 780 + Math.random() * 140, 0.065, 0.07, targetBus);
        this.synthPluck(ctx, t + 0.065, 960 + Math.random() * 160, 0.055, 0.065, targetBus);
        break;
      case 'garden_harvest':
        this.synthChimeChord(ctx, t, [523.25, 659.25, 783.99, 987.77], 0.05, 0.1, 0.26, targetBus);
        break;
      case 'breed':
        this.synthChimeChord(ctx, t, [587.33, 739.99, 880, 1174.66], 0.07, 0.14, 0.34, targetBus);
        this.synthSqueak(ctx, t + 0.24, 1.15, targetBus);
        break;
      case 'squeak':
        this.synthSqueak(ctx, t, 0.94 + Math.random() * 0.18, targetBus);
        break;
      case 'feed':
        this.synthFeed(ctx, t, targetBus);
        break;
      case 'click':
        this.synthClick(ctx, t, 520, 0.085, targetBus);
        break;
      case 'cancel':
        this.synthClick(ctx, t, 340, 0.075, targetBus);
        break;
      case 'error':
        this.synthPluck(ctx, t, 220, 0.1, 0.08, targetBus);
        this.synthPluck(ctx, t + 0.08, 185, 0.1, 0.1, targetBus);
        break;
      case 'ruin':
        this.synthMysticChord(ctx, t, targetBus);
        break;
      case 'season':
        this.synthChimeChord(ctx, t, [440, 554.37, 659.25, 880, 1108.73], 0.09, 0.11, 0.55, targetBus);
        break;
    }
  }

  private synthDig(ctx: AudioContext, t: number, crumble: boolean, bus: GainNode): void {
    if (this.noiseBuffer) {
      const src = ctx.createBufferSource();
      src.buffer = this.noiseBuffer;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = crumble ? 720 + Math.random() * 180 : 980 + Math.random() * 260;
      bp.Q.value = 1.4;

      const g = ctx.createGain();
      const dur = crumble ? 0.14 : 0.085;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(crumble ? 0.22 : 0.14, t + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      src.connect(bp);
      bp.connect(g);
      g.connect(bus);
      src.start(t, Math.random() * 1.5, dur + 0.02);
    }

    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    const startHz = crumble ? 190 : 155 + Math.random() * 35;
    osc.frequency.setValueAtTime(startHz, t);
    osc.frequency.exponentialRampToValueAtTime(68, t + (crumble ? 0.12 : 0.065));

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(crumble ? 0.16 : 0.09, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + (crumble ? 0.13 : 0.075));

    osc.connect(g);
    g.connect(bus);
    osc.start(t);
    osc.stop(t + 0.15);
  }

  private synthClick(ctx: AudioContext, t: number, freq: number, vol: number, bus: GainNode): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 1.28, t + 0.032);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.048);

    osc.connect(g);
    g.connect(bus);
    osc.start(t);
    osc.stop(t + 0.055);
  }

  private synthPluck(
    ctx: AudioContext,
    t: number,
    freq: number,
    vol: number,
    dur: number,
    bus: GainNode
  ): void {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(freq * 3.2, t);
    lp.frequency.exponentialRampToValueAtTime(freq * 1.1, t + dur);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    osc.connect(lp);
    lp.connect(g);
    g.connect(bus);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private synthSqueak(ctx: AudioContext, t: number, pitchScale: number, bus: GainNode): void {
    const chirps = [
      { offset: 0, dur: 0.075, f0: 1280, f1: 1980, f2: 1560 },
      { offset: 0.095, dur: 0.085, f0: 1420, f1: 2180, f2: 1720 },
    ];
    for (const c of chirps) {
      const t0 = t + c.offset;
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(c.f0 * pitchScale, t0);
      osc.frequency.exponentialRampToValueAtTime(c.f1 * pitchScale, t0 + c.dur * 0.48);
      osc.frequency.exponentialRampToValueAtTime(c.f2 * pitchScale, t0 + c.dur);

      lp.type = 'lowpass';
      lp.frequency.value = 3200;

      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.13, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + c.dur);

      osc.connect(lp);
      lp.connect(g);
      g.connect(bus);
      osc.start(t0);
      osc.stop(t0 + c.dur + 0.015);
    }
  }

  private synthFeed(ctx: AudioContext, t: number, bus: GainNode): void {
    for (let i = 0; i < 2; i++) {
      const t0 = t + i * 0.065;
      if (this.noiseBuffer) {
        const src = ctx.createBufferSource();
        src.buffer = this.noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = 1800 + i * 350;
        bp.Q.value = 2.0;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.0001, t0);
        g.gain.linearRampToValueAtTime(0.12, t0 + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.045);
        src.connect(bp);
        bp.connect(g);
        g.connect(bus);
        src.start(t0, Math.random(), 0.055);
      }
    }
    this.synthChimeChord(ctx, t + 0.12, [659.25, 880, 1174.66], 0.055, 0.12, 0.22, bus);
  }

  private synthChimeChord(
    ctx: AudioContext,
    t: number,
    notes: number[],
    step: number,
    vol: number,
    dur: number,
    bus: GainNode
  ): void {
    notes.forEach((freq, idx) => {
      const t0 = t + idx * step;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);

      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);

      osc.connect(g);
      g.connect(bus);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    });
  }

  private synthMysticChord(ctx: AudioContext, t: number, bus: GainNode): void {
    const notes = [329.63, 415.3, 493.88, 622.25, 739.99, 987.77];
    notes.forEach((freq, idx) => {
      const t0 = t + idx * 0.065;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = idx % 2 === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t0);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 2600;

      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.095, t0 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.95);

      osc.connect(lp);
      lp.connect(g);
      g.connect(bus);
      osc.start(t0);
      osc.stop(t0 + 1.0);
    });
  }

  public dispose(): void {
    if (this.ambienceTimer !== null) {
      window.clearTimeout(this.ambienceTimer);
      this.ambienceTimer = null;
    }
    this.bgmTitleEl?.pause();
    this.bgmBurrowEl?.pause();
  }
}

export const sound = new CozyAudioEngine();
