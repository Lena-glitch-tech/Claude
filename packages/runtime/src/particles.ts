/**
 * Single-canvas particle field. No DOM node per particle: sprites are
 * pre-rendered once per (shape, color) and blitted with drawImage.
 * Measured FPS sheds particles on slow devices and finally stops the
 * effect (the static decor stays) instead of janking the page.
 */
import { luminance, type ParticleShape } from "@glintfox/core";
import type { Box } from "./safezones";
import { pageScrollY } from "./scroller";
import type { StyleKit } from "./styles/types";

export interface ParticleOptions {
  shape: ParticleShape;
  image?: string;
  palette: string[];
  /** 0–100 sliders from the pack */
  density: number;
  speed: number;
  size: number;
  wind: number;
  opacity: number;
  /** Device tier × mobile multiplier. */
  countScale: number;
  dprCap: number;
  kit: StyleKit | null;
  /** When set, particles fade over these viewport boxes (text-safe mode). */
  safeBoxes?: () => Box[];
  onDegrade?: (reason: "stopped") => void;
}

interface P {
  x: number;
  y: number;
  vx: number;
  vy: number;
  s: number;
  r: number;
  vr: number;
  ph: number;
  vph: number;
  z: number;
  spr: number;
  /** seconds left; < 0 = lives forever (respawns) */
  life: number;
  max: number;
}

const MAX = 320;
const MIN = 8;

interface Motion {
  fall: [number, number];
  sway: number;
  spin: number;
  flip: boolean;
  twinkle?: boolean;
  /** Wings beat: the sprite squashes vertically but never goes edge-on. */
  flap?: boolean;
}

const MOTION: Record<ParticleShape, Motion> = {
  snow: { fall: [22, 60], sway: 18, spin: 0.4, flip: false },
  confetti: { fall: [60, 130], sway: 14, spin: 4, flip: true },
  leaves: { fall: [35, 80], sway: 40, spin: 1.4, flip: true },
  petals: { fall: [30, 70], sway: 34, spin: 1.2, flip: true },
  hearts: { fall: [25, 55], sway: 20, spin: 0.3, flip: false },
  sparkles: { fall: [8, 24], sway: 10, spin: 0.6, flip: false, twinkle: true },
  shamrocks: { fall: [28, 64], sway: 30, spin: 1, flip: true },
  stars: { fall: [16, 40], sway: 12, spin: 0.8, flip: false, twinkle: true },
  pumpkins: { fall: [26, 56], sway: 16, spin: 0.5, flip: false },
  bats: { fall: [20, 50], sway: 46, spin: 0.15, flip: false, flap: true },
  eggs: { fall: [26, 56], sway: 16, spin: 0.6, flip: false },
  fireworks: { fall: [10, 28], sway: 10, spin: 0.4, flip: false, twinkle: true },
  custom: { fall: [30, 70], sway: 22, spin: 0.8, flip: false },
};

export class ParticleField {
  readonly canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private o: ParticleOptions;
  private parts: P[] = [];
  private sprites: CanvasImageSource[] = [];
  private w = 0;
  private h = 0;
  private dpr = 1;
  private target = 0;
  private raf = 0;
  private last = 0;
  private frames = 0;
  private acc = 0;
  private slowWindows = 0;
  private boxes: Box[] = [];
  private boxTime = 0;
  /** scrollY the boxes were measured at. */
  private boxY = 0;
  /** Canvas position in the viewport when the boxes were measured. */
  private org = { x: 0, y: 0 };
  running = false;
  stopped = false;

  constructor(canvas: HTMLCanvasElement, o: ParticleOptions) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: true })!;
    this.o = o;
    this.buildSprites();
  }

  /** Base size in CSS px for a particle. */
  private baseSize(): number {
    const k = this.o.shape === "snow" ? 0.75 : 1;
    return (8 + this.o.size * 0.3) * k;
  }

  private colors(): string[] {
    if (this.o.shape === "snow") return ["#ffffff"];
    const c = this.o.palette.filter((x) => luminance(x) < 0.92).slice(0, 4);
    return c.length ? c : ["#cccccc"];
  }

  private buildSprites(): void {
    const { kit, shape } = this.o;
    const px = Math.min(96, Math.ceil(this.baseSize() * 1.6 * Math.min(devicePixelRatio || 1, this.o.dprCap)));
    this.sprites = [];
    if (shape === "custom") {
      if (this.o.image) {
        const img = new Image();
        img.decoding = "async";
        img.src = this.o.image;
        this.sprites.push(img);
      }
      return;
    }
    const variants = kit ? kit.particle(shape) : [];
    const pick = shape === "snow" && kit?.snowVariant ? variants.slice(0, 1) : variants;
    for (const color of this.colors()) {
      const list = pick.length ? pick : [null];
      for (const prims of list) {
        const c = document.createElement("canvas");
        c.width = c.height = px;
        const g = c.getContext("2d")!;
        const pad = px * 0.12;
        const scale = (px - pad * 2) / 100;
        if (shape === "snow" && (!kit || kit.snowVariant === 1 || !prims)) {
          // Soft, slightly blue-shadowed flake that stays visible on white pages.
          const grad = g.createRadialGradient(px / 2, px / 2, 0, px / 2, px / 2, px / 2);
          grad.addColorStop(0, "rgba(255,255,255,1)");
          grad.addColorStop(0.45, "rgba(255,255,255,.85)");
          grad.addColorStop(0.7, "rgba(190,210,230,.35)");
          grad.addColorStop(1, "rgba(190,210,230,0)");
          g.fillStyle = grad;
          g.fillRect(0, 0, px, px);
        } else if (prims && kit) {
          g.translate(pad, pad);
          g.scale(scale, scale);
          if (shape === "snow") {
            g.shadowColor = "rgba(40,70,100,.55)";
            g.shadowBlur = 2.5 * (1 / scale);
          }
          const pal = [color, color, color, "#ffffff"];
          kit.paint(g, prims, pal, scale);
        } else {
          g.fillStyle = color;
          g.beginPath();
          g.arc(px / 2, px / 2, px / 2 - pad, 0, Math.PI * 2);
          g.fill();
        }
        this.sprites.push(c);
      }
    }
  }

  resize(w: number, h: number): void {
    this.w = w;
    this.h = h;
    this.dpr = Math.min(devicePixelRatio || 1, this.o.dprCap);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.boxTime = -Infinity; // layout changed (load, resize): measure text again next frame
    const area = (w * h) / 100000;
    const perArea = 1 + this.o.density * 0.12;
    const t = Math.round(area * perArea * this.o.countScale);
    this.target = this.o.density <= 0 ? 0 : Math.max(MIN, Math.min(MAX, t));
    let ambient = 0;
    for (const p of this.parts) if (p.life < 0) ambient++;
    for (; ambient < this.target; ambient++) this.parts.push(this.spawn(true));
    this.trim();
  }

  get count(): number {
    return this.parts.length;
  }

  get targetCount(): number {
    return this.target;
  }

  private trim(): void {
    let ambient = 0;
    this.parts = this.parts.filter((p) => p.life >= 0 || ++ambient <= this.target);
  }

  private spawn(anywhere: boolean, x?: number, y?: number, life = -1): P {
    const m = MOTION[this.o.shape];
    const z = 0.45 + Math.random() * 0.55;
    const speed = 0.4 + this.o.speed / 60;
    const fall = (m.fall[0] + Math.random() * (m.fall[1] - m.fall[0])) * speed;
    return {
      x: x ?? Math.random() * this.w,
      y: y ?? (anywhere ? Math.random() * this.h : -20 - Math.random() * 40),
      vx: (this.o.wind / 100) * 70,
      vy: life > 0 ? -20 + Math.random() * 40 : fall,
      s: this.baseSize() * (0.7 + Math.random() * 0.3) * (0.6 + z * 0.4),
      r: m.flap ? (Math.random() - 0.5) * 0.6 : Math.random() * Math.PI * 2, // bats fly upright
      vr: (Math.random() - 0.5) * 2 * m.spin,
      ph: Math.random() * Math.PI * 2,
      vph: 0.6 + Math.random() * 1.6,
      z,
      spr: (Math.random() * Math.max(1, this.sprites.length)) | 0,
      life,
      max: life,
    };
  }

  /** Cursor trail: short-lived particles at (x, y). */
  burst(x: number, y: number, n = 2): void {
    if (this.parts.length > MAX + 60) return;
    for (let i = 0; i < n; i++) this.parts.push(this.spawn(false, x + (Math.random() - 0.5) * 10, y, 0.6 + Math.random() * 0.4));
    if (!this.running && !this.stopped) this.start();
  }

  start(): void {
    if (this.running || this.stopped) return;
    this.running = true;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  pause(): void {
    this.running = false;
    cancelAnimationFrame(this.raf);
  }

  /** Permanently stops (slow device) and clears the canvas. */
  stop(): void {
    this.pause();
    this.stopped = true;
    this.parts = [];
    this.ctx.setTransform(1, 0, 0, 1, 0, 0);
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
  }

  private frame = (now: number): void => {
    if (!this.running) return;
    const dt = Math.min(0.1, (now - this.last) / 1000);
    this.last = now;
    this.measure(dt);
    if (!this.running) return;
    this.step(dt);
    this.draw(now);
    this.raf = requestAnimationFrame(this.frame);
  };

  /** Adaptive quality: every 60 frames, shed 30% of particles below 45 fps; stop below 24 fps at the minimum. */
  private measure(dt: number): void {
    this.frames++;
    if (this.frames <= 30) return; // ignore start-up jank
    this.acc += dt;
    if (this.frames % 60 !== 0) return;
    const fps = 60 / this.acc;
    this.acc = 0;
    if (fps < 45 && this.target > MIN) {
      this.target = Math.max(MIN, Math.floor(this.target * 0.7));
      this.trim();
    } else if (fps < 24 && this.target <= MIN) {
      if (++this.slowWindows >= 2) {
        this.stop();
        this.o.onDegrade?.("stopped");
      }
    } else this.slowWindows = 0;
  }

  step(dt: number): void {
    const m = MOTION[this.o.shape];
    const w = this.w;
    const h = this.h;
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const p = this.parts[i];
      p.ph += p.vph * dt;
      p.r += p.vr * dt;
      if (p.life >= 0) {
        p.life -= dt;
        p.y += p.vy * dt;
        p.x += Math.sin(p.ph) * 12 * dt;
        if (p.life <= 0) this.parts.splice(i, 1);
        continue;
      }
      p.y += p.vy * p.z * dt;
      p.x += (p.vx * p.z + Math.sin(p.ph) * m.sway * p.z) * dt;
      if (p.y > h + 30) Object.assign(p, this.spawn(false));
      else if (p.x > w + 30) p.x = -20;
      else if (p.x < -30) p.x = w + 20;
    }
  }

  private draw(now: number): void {
    const { ctx, dpr } = this;
    const m = MOTION[this.o.shape];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    const base = this.o.opacity / 100;
    const n = this.sprites.length;
    if (!n) return;
    for (const p of this.parts) {
      const spr = this.sprites[p.spr % n];
      if (spr instanceof HTMLImageElement && !spr.complete) continue;
      let a = base * (0.55 + p.z * 0.45);
      if (m.twinkle) a *= 0.55 + 0.45 * Math.sin(p.ph * 3);
      if (p.life >= 0) a *= p.life / p.max;
      const cos = Math.cos(p.r);
      const sin = Math.sin(p.r);
      const sy = m.flip ? Math.cos(p.ph) : m.flap ? 0.5 + 0.5 * Math.abs(Math.cos(p.ph * 4)) : 1;
      ctx.globalAlpha = a;
      ctx.setTransform(dpr * cos, dpr * sin, -dpr * sin * sy, dpr * cos * sy, dpr * p.x, dpr * p.y);
      ctx.drawImage(spr, -p.s / 2, -p.s / 2, p.s, p.s);
    }
    ctx.globalAlpha = 1;
    if (this.o.safeBoxes) {
      // Boxes are in viewport coordinates. On the storefront the canvas is fixed and text
      // moves under it while the page scrolls, so measure again every frame the scroll changed.
      if (now - this.boxTime > 400 || pageScrollY() !== this.boxY) {
        this.boxes = this.o.safeBoxes();
        this.org = this.canvas.getBoundingClientRect(); // a contained preview's canvas starts at its container
        this.boxTime = now;
        this.boxY = pageScrollY();
      }
      // Text-safe: clear particles over text, navigation, buttons and price/CTA areas.
      ctx.setTransform(dpr, 0, 0, dpr, -dpr * this.org.x, -dpr * this.org.y);
      ctx.globalCompositeOperation = "destination-out";
      ctx.fillStyle = "#000"; // fully clear: partial overlays can push AA-contrast text below 4.5:1
      for (const b of this.boxes) ctx.fillRect(b.x, b.y, b.w, b.h);
      ctx.globalCompositeOperation = "source-over";
    }
  }
}
