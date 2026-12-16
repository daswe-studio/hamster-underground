import { sound } from './platform';

type EasterEggAction = 'blink' | 'wave' | 'puff' | 'seed' | 'hide' | 'sunflower';

interface DustMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  phase: number;
  alpha: number;
}

interface Ripple {
  t: number;
  speed: number;
  offsetX: number;
  offsetY: number;
}

interface SceneLandmarks {
  lanterns: Array<{ x: number; y: number; r: number }>;
  mushrooms: Array<{ x: number; y: number; r: number; color: string }>;
  crystals: Array<{ x: number; y: number; r: number; color: string }>;
  pond: { x: number; y: number; rx: number; ry: number };
  sunflowers: Array<{ x: number; y: number; r: number }>;
  sprouts: Array<{ x: number; y: number }>;
  hamsterIdle: { x: number; y: number; scale: number };
  hamsterEat: { x: number; y: number; scale: number };
  hamsterPeek: { x: number; y: number; scale: number };
}

const PORTRAIT_LANDMARKS: SceneLandmarks = {
  lanterns: [
    { x: 0.793, y: 0.608, r: 0.085 },
    { x: 0.882, y: 0.618, r: 0.075 },
    { x: 0.692, y: 0.448, r: 0.065 },
  ],
  mushrooms: [
    { x: 0.132, y: 0.608, r: 0.085, color: 'rgba(130, 245, 224, 0.32)' },
    { x: 0.075, y: 0.632, r: 0.055, color: 'rgba(135, 240, 255, 0.28)' },
    { x: 0.174, y: 0.638, r: 0.05, color: 'rgba(155, 250, 220, 0.24)' },
  ],
  crystals: [
    { x: 0.412, y: 0.638, r: 0.075, color: 'rgba(225, 178, 255, 0.30)' },
    { x: 0.908, y: 0.542, r: 0.065, color: 'rgba(176, 232, 255, 0.30)' },
  ],
  pond: { x: 0.252, y: 0.688, rx: 0.125, ry: 0.022 },
  sunflowers: [
    { x: 0.172, y: 0.155, r: 0.055 },
    { x: 0.065, y: 0.20, r: 0.042 },
    { x: 0.725, y: 0.208, r: 0.045 },
    { x: 0.942, y: 0.19, r: 0.05 },
  ],
  sprouts: [
    { x: 0.755, y: 0.672 },
    { x: 0.805, y: 0.668 },
    { x: 0.858, y: 0.666 },
    { x: 0.905, y: 0.660 },
  ],
  hamsterIdle: { x: 0.545, y: 0.548, scale: 0.044 },
  hamsterEat: { x: 0.295, y: 0.478, scale: 0.048 },
  hamsterPeek: { x: 0.556, y: 0.352, scale: 0.043 },
};

const WIDE_LANDMARKS: SceneLandmarks = {
  lanterns: [
    { x: 0.024, y: 0.365, r: 0.055 },
    { x: 0.336, y: 0.436, r: 0.065 },
    { x: 0.522, y: 0.468, r: 0.065 },
    { x: 0.864, y: 0.376, r: 0.06 },
    { x: 0.766, y: 0.686, r: 0.065 },
    { x: 0.926, y: 0.746, r: 0.06 },
  ],
  mushrooms: [{ x: 0.758, y: 0.482, r: 0.068, color: 'rgba(130, 245, 224, 0.30)' }],
  crystals: [
    { x: 0.925, y: 0.392, r: 0.045, color: 'rgba(182, 232, 255, 0.28)' },
    { x: 0.972, y: 0.56, r: 0.055, color: 'rgba(225, 178, 255, 0.30)' },
  ],
  pond: { x: 0.734, y: 0.816, rx: 0.062, ry: 0.026 },
  sunflowers: [
    { x: 0.092, y: 0.068, r: 0.036 },
    { x: 0.238, y: 0.088, r: 0.032 },
    { x: 0.758, y: 0.105, r: 0.032 },
    { x: 0.916, y: 0.062, r: 0.038 },
  ],
  sprouts: [
    { x: 0.88, y: 0.862 },
    { x: 0.918, y: 0.848 },
    { x: 0.955, y: 0.866 },
  ],
  hamsterIdle: { x: 0.835, y: 0.545, scale: 0.033 },
  hamsterEat: { x: 0.198, y: 0.625, scale: 0.036 },
  hamsterPeek: { x: 0.455, y: 0.492, scale: 0.032 },
};

/**
 * Independent lightweight title-screen showcase controller:
 * - Renders subtle looping life (lanterns, glowing mushrooms, pond ripples,
 *   golden dust motes, swaying sunbeams/sprouts, and 3 animated burrow hamsters)
 *   over the bespoke proportional underground kingdom illustration.
 * - Manages the Logo Hamster interactive Easter egg without touching game state.
 * - Cleanly pauses on tab hide, game start, or when dynamic background is disabled.
 */
export class TitleSceneController {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D | null;
  private portraitImg: HTMLImageElement;
  private wideImg: HTMLImageElement;
  private portraitLoaded = false;
  private wideLoaded = false;

  private active = false;
  private dynamicEnabled = true;
  private animationsEnabled = true;
  private hidden = false;
  private rafId = 0;
  private lastTime = 0;
  private elapsed = 0;
  private width = 1;
  private height = 1;
  private dpr = 1;

  private motes: DustMote[] = [];
  private ripples: Ripple[] = [];

  // Logo hamster Easter egg state
  private logoHamsterBtn: HTMLElement | null;
  private logoHamsterSvg: HTMLElement | null;
  private clickCount = 0;
  private eggTimer: number | null = null;
  private currentEgg: EasterEggAction | null = null;

  private boundResize: () => void;

  constructor(canvas: HTMLCanvasElement, logoHamsterBtn: HTMLElement | null) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.logoHamsterBtn = logoHamsterBtn;
    this.logoHamsterSvg = logoHamsterBtn?.querySelector('.logo-hamster-svg') ?? null;

    this.portraitImg = new Image();
    this.portraitImg.onload = () => {
      this.portraitLoaded = true;
      if (this.active) this.renderFrame(this.elapsed);
    };


    this.wideImg = new Image();
    this.wideImg.onload = () => {
      this.wideLoaded = true;
      if (this.active) this.renderFrame(this.elapsed);
    };


    this.initParticles();
    this.boundResize = () => this.resize();
    window.addEventListener('resize', this.boundResize);
    window.visualViewport?.addEventListener('resize', this.boundResize);

    this.bindLogoHamsterEgg();
    this.resize();
  }

  private initParticles(): void {
    this.motes = [];
    for (let i = 0; i < 22; i++) {
      this.motes.push({
        x: Math.random(),
        y: Math.random() * 0.78,
        vx: (Math.random() - 0.5) * 0.008,
        vy: -0.004 - Math.random() * 0.007,
        r: 1.4 + Math.random() * 2.4,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.22 + Math.random() * 0.42,
      });
    }
    this.ripples = [
      { t: 0.0, speed: 0.24, offsetX: -0.18, offsetY: 0.05 },
      { t: 0.45, speed: 0.21, offsetX: 0.22, offsetY: -0.08 },
      { t: 0.78, speed: 0.26, offsetX: 0.02, offsetY: 0.14 },
    ];
  }

  private bindLogoHamsterEgg(): void {
    if (!this.logoHamsterBtn) return;
    this.logoHamsterBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      sound.unlock();
      this.triggerLogoHamsterEgg();
    });
  }

  private triggerLogoHamsterEgg(): void {
    if (!this.logoHamsterSvg || !this.logoHamsterBtn) return;
    this.clickCount += 1;

    const baseActions: EasterEggAction[] = ['blink', 'wave', 'puff', 'seed', 'hide'];
    let action: EasterEggAction;

    // After repeated clicks, occasionally raise a blooming little sunflower!
    if (this.clickCount >= 5 && (this.clickCount === 5 || Math.random() < 0.38)) {
      action = 'sunflower';
    } else {
      const pool = baseActions.filter((a) => a !== this.currentEgg);
      action = pool[Math.floor(Math.random() * pool.length)];
    }

    this.clearEggClasses();
    this.currentEgg = action;

    // Force reflow so rapid re-triggers animate crisply
    void this.logoHamsterSvg.offsetWidth;
    this.logoHamsterBtn.classList.add(`egg-${action}`);

    if (action === 'seed') {
      sound.play('feed');
    } else if (action === 'sunflower') {
      sound.play('garden_harvest');
    } else {
      sound.play('squeak');
    }

    const durationMs =
      action === 'hide' ? 1450 : action === 'sunflower' ? 1900 : action === 'seed' ? 1500 : 1200;

    if (this.eggTimer !== null) {
      window.clearTimeout(this.eggTimer);
    }
    this.eggTimer = window.setTimeout(() => {
      this.clearEggClasses();
      this.eggTimer = null;
    }, durationMs);
  }

  private clearEggClasses(): void {
    if (!this.logoHamsterBtn) return;
    this.logoHamsterBtn.classList.remove(
      'egg-blink',
      'egg-wave',
      'egg-puff',
      'egg-seed',
      'egg-hide',
      'egg-sunflower'
    );
  }

  public setDynamicEnabled(enabled: boolean): void {
    this.dynamicEnabled = enabled;
    if (this.active) {
      if (this.shouldAnimate()) {
        this.ensureLoop();
      } else {
        this.stopLoop();
        this.renderFrame(this.elapsed);
      }
    }
  }

  public setAnimationsEnabled(enabled: boolean): void {
    this.animationsEnabled = enabled;
    if (this.active) {
      if (this.shouldAnimate()) {
        this.ensureLoop();
      } else {
        this.stopLoop();
        this.renderFrame(this.elapsed);
      }
    }
  }

  public setDocumentHidden(hidden: boolean): void {
    this.hidden = hidden;
    if (hidden) {
      this.stopLoop();
    } else if (this.active && this.shouldAnimate()) {
      this.lastTime = performance.now();
      this.ensureLoop();
    }
  }

  private shouldAnimate(): boolean {
    return this.active && !this.hidden && this.dynamicEnabled && this.animationsEnabled;
  }

  public start(): void {
    this.active = true;
    this.resize();
    this.renderFrame(this.elapsed);
    if (this.shouldAnimate()) {
      this.lastTime = performance.now();
      this.ensureLoop();
    }
  }

  public stop(): void {
    this.active = false;
    this.stopLoop();
  }

  private ensureLoop(): void {
    if (this.rafId !== 0) return;
    this.lastTime = performance.now();
    const tick = (now: number) => {
      if (!this.shouldAnimate()) {
        this.rafId = 0;
        return;
      }
      const dt = Math.min((now - this.lastTime) / 1000, 0.08);
      this.lastTime = now;
      this.elapsed += dt;
      this.stepParticles(dt);
      this.renderFrame(this.elapsed);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  private stopLoop(): void {
    if (this.rafId !== 0) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  public resize(): void {
    const cssW = Math.max(1, window.innerWidth);
    const cssH = Math.max(1, window.innerHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.width = cssW;
    this.height = cssH;
    this.canvas.width = Math.round(cssW * this.dpr);
    this.canvas.height = Math.round(cssH * this.dpr);
    if (this.active) {
      this.renderFrame(this.elapsed);
    }
  }

  private stepParticles(dt: number): void {
    for (const m of this.motes) {
      m.x += (m.vx + Math.sin(this.elapsed * 0.7 + m.phase) * 0.004) * dt;
      m.y += m.vy * dt;
      if (m.y < -0.02) {
        m.y = 0.76 + Math.random() * 0.05;
        m.x = Math.random();
      }
      if (m.x < -0.03) m.x = 1.03;
      if (m.x > 1.03) m.x = -0.03;
    }
    for (const r of this.ripples) {
      r.t = (r.t + r.speed * dt) % 1;
    }
  }

  private renderFrame(t: number): void {
    const ctx = this.ctx;
    if (!ctx) return;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);
    const w = this.width;
    const h = this.height;

    const isPortrait = h >= w * 1.02;
    const img = isPortrait ? this.portraitImg : this.wideImg;
    if(!img.hasAttribute('src')) img.src=isPortrait?'assets/backgrounds/title_kingdom_portrait.png':'assets/backgrounds/title_kingdom_wide.png';
    const loaded = isPortrait ? this.portraitLoaded : this.wideLoaded;
    const lm = isPortrait ? PORTRAIT_LANDMARKS : WIDE_LANDMARKS;

    // Warm fallback backdrop while image decodes
    const fallbackGrad = ctx.createLinearGradient(0, 0, 0, h);
    fallbackGrad.addColorStop(0, '#fdf0cd');
    fallbackGrad.addColorStop(0.32, '#c88d51');
    fallbackGrad.addColorStop(1, '#4c2c16');
    ctx.fillStyle = fallbackGrad;
    ctx.fillRect(0, 0, w, h);

    // Proportional "cover" rect so the illustration never stretches or distorts
    let drawX = 0;
    let drawY = 0;
    let drawW = w;
    let drawH = h;

    if (loaded && img.naturalWidth > 0 && img.naturalHeight > 0) {
      const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      drawW = img.naturalWidth * scale;
      drawH = img.naturalHeight * scale;
      drawX = (w - drawW) * 0.5;
      // Bias slightly toward top on portrait so top sunflowers & upper burrow stay framed nicely
      drawY = isPortrait ? (h - drawH) * 0.35 : (h - drawH) * 0.45;
      ctx.drawImage(img, drawX, drawY, drawW, drawH);
    }

    const toX = (nx: number) => drawX + nx * drawW;
    const toY = (ny: number) => drawY + ny * drawH;
    const unit = Math.min(drawW, drawH);

    // Subtle animated sunbeam shimmer from the top sky
    if (this.dynamicEnabled) {
      ctx.save();
      const beamAlpha = 0.08 + Math.sin(t * 0.75) * 0.03;
      const beamGrad = ctx.createLinearGradient(w * 0.25, 0, w * 0.65, h * 0.46);
      beamGrad.addColorStop(0, `rgba(255, 248, 210, ${beamAlpha})`);
      beamGrad.addColorStop(1, 'rgba(255, 240, 185, 0)');
      ctx.fillStyle = beamGrad;
      ctx.beginPath();
      ctx.moveTo(w * 0.14, 0);
      ctx.lineTo(w * 0.56, 0);
      ctx.lineTo(w * 0.78 + Math.sin(t * 0.4) * 14, h * 0.45);
      ctx.lineTo(w * 0.30 + Math.sin(t * 0.4) * 10, h * 0.45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 1. Glowing mushrooms & crystals breathing aura
    for (let i = 0; i < lm.mushrooms.length; i++) {
      const m = lm.mushrooms[i];
      const pulse = this.dynamicEnabled ? 0.65 + 0.35 * Math.sin(t * 1.45 + i * 1.7) : 0.75;
      const cx = toX(m.x);
      const cy = toY(m.y);
      const rad = m.r * unit * (0.94 + pulse * 0.12);
      const g = ctx.createRadialGradient(cx, cy, rad * 0.1, cx, cy, rad);
      g.addColorStop(0, m.color);
      g.addColorStop(1, 'rgba(130, 245, 224, 0)');
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    for (let i = 0; i < lm.crystals.length; i++) {
      const c = lm.crystals[i];
      const pulse = this.dynamicEnabled ? 0.6 + 0.4 * Math.sin(t * 1.8 + i * 2.3) : 0.7;
      const cx = toX(c.x);
      const cy = toY(c.y);
      const rad = c.r * unit;
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      g.addColorStop(0, c.color);
      g.addColorStop(1, 'rgba(220, 190, 255, 0)');
      ctx.save();
      ctx.globalAlpha = pulse;
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 2. Underground spring pond gentle ripples
    const pondX = toX(lm.pond.x);
    const pondY = toY(lm.pond.y);
    const pondRx = lm.pond.rx * drawW;
    const pondRy = lm.pond.ry * drawH;
    ctx.save();
    for (const r of this.ripples) {
      const prog = this.dynamicEnabled ? r.t : 0.35;
      const alpha = (1 - prog) * 0.42;
      ctx.strokeStyle = `rgba(235, 252, 255, ${alpha.toFixed(3)})`;
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(
        pondX + r.offsetX * pondRx,
        pondY + r.offsetY * pondRy,
        Math.max(2, pondRx * (0.14 + prog * 0.46)),
        Math.max(1, pondRy * (0.14 + prog * 0.44)),
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
    }
    ctx.restore();

    // 3. Gently swaying sunflower highlights & sprouts
    if (this.dynamicEnabled) {
      ctx.save();
      for (let i = 0; i < lm.sunflowers.length; i++) {
        const sf = lm.sunflowers[i];
        const sway = Math.sin(t * 1.35 + i * 1.5) * 3.2;
        const cx = toX(sf.x) + sway;
        const cy = toY(sf.y);
        const rad = sf.r * unit;
        const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
        glow.addColorStop(0, 'rgba(255, 232, 130, 0.22)');
        glow.addColorStop(1, 'rgba(255, 224, 110, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < lm.sprouts.length; i++) {
        const sp = lm.sprouts[i];
        const sx = toX(sp.x);
        const sy = toY(sp.y);
        const tilt = Math.sin(t * 2.1 + i * 1.2) * 0.14;
        ctx.save();
        ctx.translate(sx, sy);
        ctx.rotate(tilt);
        ctx.fillStyle = 'rgba(154, 222, 108, 0.55)';
        ctx.beginPath();
        ctx.ellipse(-4, -5, 4.2, 2.1, -0.5, 0, Math.PI * 2);
        ctx.ellipse(4, -5.5, 4.2, 2.1, 0.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      ctx.restore();
    }

    // 4. Three cute animated burrow hamsters (matching game hamster art style!)
    this.drawBurrowHamsterIdle(
      ctx,
      toX(lm.hamsterIdle.x),
      toY(lm.hamsterIdle.y),
      lm.hamsterIdle.scale * unit,
      t
    );
    this.drawBurrowHamsterEating(
      ctx,
      toX(lm.hamsterEat.x),
      toY(lm.hamsterEat.y),
      lm.hamsterEat.scale * unit,
      t
    );
    this.drawBurrowHamsterPeeking(
      ctx,
      toX(lm.hamsterPeek.x),
      toY(lm.hamsterPeek.y),
      lm.hamsterPeek.scale * unit,
      t
    );

    // 5. Warm lantern flicker halos
    for (let i = 0; i < lm.lanterns.length; i++) {
      const l = lm.lanterns[i];
      const flicker = this.dynamicEnabled
        ? 0.84 + Math.sin(t * 3.1 + i * 2.1) * 0.1 + Math.sin(t * 7.3 + i) * 0.05
        : 0.9;
      const cx = toX(l.x);
      const cy = toY(l.y);
      const rad = l.r * unit * flicker;
      const g = ctx.createRadialGradient(cx, cy, 2, cx, cy, rad);
      g.addColorStop(0, 'rgba(255, 232, 146, 0.42)');
      g.addColorStop(0.5, 'rgba(255, 192, 86, 0.16)');
      g.addColorStop(1, 'rgba(255, 172, 64, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, rad, 0, Math.PI * 2);
      ctx.fill();
    }

    // 6. Sparse floating golden dust motes
    ctx.save();
    for (const m of this.motes) {
      const px = m.x * w;
      const py = m.y * h;
      const twinkle = this.dynamicEnabled ? 0.5 + 0.5 * Math.sin(t * 2.2 + m.phase) : 0.65;
      ctx.fillStyle = `rgba(255, 240, 178, ${(m.alpha * twinkle).toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(px, py, m.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 7. Soft vignette & gentle lower-zone warm grounding for crisp menu legibility
    const bottomFade = ctx.createLinearGradient(0, h * 0.58, 0, h);
    bottomFade.addColorStop(0, 'rgba(38, 21, 10, 0)');
    bottomFade.addColorStop(0.6, 'rgba(38, 21, 10, 0.24)');
    bottomFade.addColorStop(1, 'rgba(28, 15, 7, 0.52)');
    ctx.fillStyle = bottomFade;
    ctx.fillRect(0, h * 0.58, w, h * 0.42);

    ctx.restore();
  }

  private drawBurrowHamsterIdle(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    t: number
  ): void {
    const breath = this.dynamicEnabled ? Math.sin(t * 2.4) * 0.035 : 0;
    const blinkCycle = this.dynamicEnabled ? t % 4.6 : 1;
    const isBlinking = blinkCycle > 4.42;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1 + breath * 0.6, 1 - breath);

    // Soft contact shadow
    ctx.fillStyle = 'rgba(48, 25, 11, 0.26)';
    ctx.beginPath();
    ctx.ellipse(0, size * 0.42, size * 0.52, size * 0.16, 0, 0, Math.PI * 2);
    ctx.fill();

    // Round body (golden cream)
    ctx.fillStyle = '#f6cf8e';
    ctx.strokeStyle = '#442412';
    ctx.lineWidth = Math.max(1.4, size * 0.065);
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.5, size * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cream belly
    ctx.fillStyle = '#fff6e4';
    ctx.beginPath();
    ctx.ellipse(0, size * 0.12, size * 0.34, size * 0.28, 0, 0, Math.PI * 2);
    ctx.fill();

    // Cute ears
    const earOffsets = [-0.32, 0.32];
    for (const eo of earOffsets) {
      ctx.fillStyle = '#f6cf8e';
      ctx.beginPath();
      ctx.arc(size * eo, -size * 0.34, size * 0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f5a8b0';
      ctx.beginPath();
      ctx.arc(size * eo, -size * 0.34, size * 0.075, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rosy cheeks
    ctx.fillStyle = 'rgba(244, 146, 162, 0.72)';
    ctx.beginPath();
    ctx.ellipse(-size * 0.24, -size * 0.02, size * 0.1, size * 0.06, 0, 0, Math.PI * 2);
    ctx.ellipse(size * 0.24, -size * 0.02, size * 0.1, size * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes (blinking)
    if (isBlinking) {
      ctx.strokeStyle = '#442412';
      ctx.lineWidth = Math.max(1.3, size * 0.06);
      ctx.beginPath();
      ctx.arc(-size * 0.15, -size * 0.1, size * 0.065, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(size * 0.15, -size * 0.1, size * 0.065, 0.15, Math.PI - 0.15);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#3c1e0e';
      ctx.beginPath();
      ctx.arc(-size * 0.15, -size * 0.1, size * 0.07, 0, Math.PI * 2);
      ctx.arc(size * 0.15, -size * 0.1, size * 0.07, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(-size * 0.17, -size * 0.125, size * 0.026, 0, Math.PI * 2);
      ctx.arc(size * 0.13, -size * 0.125, size * 0.026, 0, Math.PI * 2);
      ctx.fill();
    }

    // Tiny pink nose & smile
    ctx.fillStyle = '#ef8ca0';
    ctx.beginPath();
    ctx.arc(0, -size * 0.03, size * 0.04, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawBurrowHamsterEating(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    t: number
  ): void {
    const chew = this.dynamicEnabled ? Math.sin(t * 7.5) * 0.05 : 0;
    const blink = this.dynamicEnabled ? (t + 1.9) % 5.2 > 5.04 : false;

    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1 + chew * 0.5, 1 - chew * 0.4);

    // Shadow
    ctx.fillStyle = 'rgba(48, 25, 11, 0.28)';
    ctx.beginPath();
    ctx.ellipse(0, size * 0.42, size * 0.5, size * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Calico cream body
    ctx.fillStyle = '#fff5e4';
    ctx.strokeStyle = '#442412';
    ctx.lineWidth = Math.max(1.4, size * 0.065);
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.48, size * 0.44, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Caramel calico patch
    ctx.fillStyle = '#d98f4e';
    ctx.beginPath();
    ctx.arc(-size * 0.2, -size * 0.18, size * 0.22, 0, Math.PI * 2);
    ctx.fill();

    // Ears
    for (const eo of [-0.3, 0.3]) {
      ctx.fillStyle = eo < 0 ? '#d98f4e' : '#f6cf8e';
      ctx.beginPath();
      ctx.arc(size * eo, -size * 0.34, size * 0.14, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Chubby cheeks
    ctx.fillStyle = 'rgba(244, 146, 162, 0.78)';
    ctx.beginPath();
    ctx.ellipse(-size * 0.24, 0, size * 0.11, size * 0.075, 0, 0, Math.PI * 2);
    ctx.ellipse(size * 0.24, 0, size * 0.11, size * 0.075, 0, 0, Math.PI * 2);
    ctx.fill();

    // Eyes
    if (blink) {
      ctx.strokeStyle = '#442412';
      ctx.lineWidth = Math.max(1.2, size * 0.06);
      ctx.beginPath();
      ctx.moveTo(-size * 0.2, -size * 0.12);
      ctx.lineTo(-size * 0.09, -size * 0.12);
      ctx.moveTo(size * 0.09, -size * 0.12);
      ctx.lineTo(size * 0.2, -size * 0.12);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#3c1e0e';
      ctx.beginPath();
      ctx.arc(-size * 0.14, -size * 0.12, size * 0.068, 0, Math.PI * 2);
      ctx.arc(size * 0.14, -size * 0.12, size * 0.068, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(-size * 0.16, -size * 0.145, size * 0.024, 0, Math.PI * 2);
      ctx.arc(size * 0.12, -size * 0.145, size * 0.024, 0, Math.PI * 2);
      ctx.fill();
    }

    // Striped sunflower seed held in tiny paws (bobs with nibble)
    ctx.save();
    ctx.translate(0, size * 0.14 + chew * size * 0.8);
    ctx.fillStyle = '#6c4830';
    ctx.strokeStyle = '#442412';
    ctx.lineWidth = Math.max(1.1, size * 0.05);
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.14, size * 0.22, 0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#f8e6bd';
    ctx.lineWidth = Math.max(1.0, size * 0.045);
    ctx.beginPath();
    ctx.moveTo(-size * 0.04, -size * 0.14);
    ctx.lineTo(-size * 0.04, size * 0.14);
    ctx.moveTo(size * 0.04, -size * 0.14);
    ctx.lineTo(size * 0.04, size * 0.14);
    ctx.stroke();
    // Paws
    ctx.fillStyle = '#f7b6be';
    ctx.beginPath();
    ctx.arc(-size * 0.15, size * 0.02, size * 0.07, 0, Math.PI * 2);
    ctx.arc(size * 0.15, size * 0.02, size * 0.07, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  private drawBurrowHamsterPeeking(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    size: number,
    t: number
  ): void {
    // Smooth periodic peek-out cycle (appears ~45% of each 8-second cycle)
    let peekAmount = 0.85;
    if (this.dynamicEnabled) {
      const phase = t % 8.4;
      if (phase < 1.2) {
        peekAmount = phase / 1.2;
      } else if (phase < 4.2) {
        peekAmount = 1;
      } else if (phase < 5.2) {
        peekAmount = 1 - (phase - 4.2);
      } else {
        peekAmount = 0;
      }
      // Smoothstep easing
      peekAmount = peekAmount * peekAmount * (3 - 2 * peekAmount);
    }

    if (peekAmount <= 0.03) return;

    ctx.save();
    // Clip at tunnel ledge so hamster emerges cleanly from the burrow opening
    ctx.beginPath();
    ctx.rect(x - size * 0.9, y - size * 1.1, size * 1.8, size * 1.15);
    ctx.clip();

    const offsetY = (1 - peekAmount) * size * 0.85;
    ctx.translate(x, y + offsetY);

    // Cocoa-cream head peeking up
    ctx.fillStyle = '#c89b6e';
    ctx.strokeStyle = '#442412';
    ctx.lineWidth = Math.max(1.4, size * 0.065);
    ctx.beginPath();
    ctx.arc(0, -size * 0.12, size * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Cream muzzle
    ctx.fillStyle = '#fff5e4';
    ctx.beginPath();
    ctx.ellipse(0, size * 0.02, size * 0.28, size * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ears
    for (const eo of [-0.28, 0.28]) {
      ctx.fillStyle = '#c89b6e';
      ctx.beginPath();
      ctx.arc(size * eo, -size * 0.42, size * 0.13, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#f5a8b0';
      ctx.beginPath();
      ctx.arc(size * eo, -size * 0.42, size * 0.06, 0, Math.PI * 2);
      ctx.fill();
    }

    // Curious eyes
    ctx.fillStyle = '#3c1e0e';
    ctx.beginPath();
    ctx.arc(-size * 0.14, -size * 0.16, size * 0.065, 0, Math.PI * 2);
    ctx.arc(size * 0.14, -size * 0.16, size * 0.065, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-size * 0.16, -size * 0.185, size * 0.024, 0, Math.PI * 2);
    ctx.arc(size * 0.12, -size * 0.185, size * 0.024, 0, Math.PI * 2);
    ctx.fill();

    // Rosy cheeks & tiny paws on rim
    ctx.fillStyle = 'rgba(244, 146, 162, 0.72)';
    ctx.beginPath();
    ctx.ellipse(-size * 0.24, -size * 0.05, size * 0.09, size * 0.055, 0, 0, Math.PI * 2);
    ctx.ellipse(size * 0.24, -size * 0.05, size * 0.09, size * 0.055, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f7b6be';
    ctx.strokeStyle = '#442412';
    ctx.lineWidth = Math.max(1.1, size * 0.05);
    ctx.beginPath();
    ctx.ellipse(-size * 0.22, size * 0.04, size * 0.09, size * 0.06, 0, 0, Math.PI * 2);
    ctx.ellipse(size * 0.22, size * 0.04, size * 0.09, size * 0.06, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.restore();
  }

  public dispose(): void {
    this.stop();
    if (this.eggTimer !== null) {
      window.clearTimeout(this.eggTimer);
      this.eggTimer = null;
    }
    window.removeEventListener('resize', this.boundResize);
    window.visualViewport?.removeEventListener('resize', this.boundResize);
  }
}
