/**
 * A Scene renders one pack: canvas particles, DOM decor and controls.
 * Used by the storefront (root = document.body) and by the admin previews
 * (root = a container, `contained: true`).
 */
import { onDevice, type A11ySettings, type Pack, type PerfMode } from "@glintfox/core";
import { injectCss } from "./css";
import { mountBadges } from "./elements/badges";
import { mountControls } from "./elements/controls";
import { mountRibbon } from "./elements/ribbon";

/** Defined by the storefront core build, which loads the promo bar from glintfox-promo.js instead. */
declare const __GLINTFOX_LEAN__: boolean | undefined;
import { el, type Mounted, type SceneCtx } from "./elements/types";
import { debounce, detectTier, isMobileViewport, prefersReducedMotion, throttle, TIER_DPR, TIER_SCALE, type Tier } from "./env";
import { ParticleField } from "./particles";
import { collectSafeBoxes, isOverlayOpen, type Box } from "./safezones";
import { onPageScroll, pageScroller, pageScrollY, resetScroller, scrollsInWrapper } from "./scroller";
import type { StyleKit } from "./styles/types";

/**
 * The theme's header, most specific first. Horizon puts its header in <header-component>
 * inside a <header> section wrapper, with the announcement bar in a <div> before it, so
 * the generic "last header-group section" rule (which counts <div>s only) would pick the
 * announcement bar there.
 */
export const HEADER_SELECTORS =
  "[data-gf-header],sticky-header,header-component,.header-wrapper,header.header,.site-header,#shopify-section-header,header.shopify-section-group-header-group,.shopify-section-group-header-group:last-of-type,header[role='banner'],header";
export const HERO_SELECTORS =
  "[data-gf-hero],.banner,slideshow-component,.slideshow,.image-banner,.hero,[class*='hero'],[id*='image_banner'],[id*='slideshow']";
/** Extra boxes protected in text-safe mode. */
/** Text that particles must never cover (WCAG AA contrast is only guaranteed where nothing is drawn). */
export const TEXT_SELECTORS = "h1,h2,h3,h4,p,li>a,label,.price,.banner__heading,.banner__text,.product__title,.card__heading,.caption,button,.button";

export interface SceneOptions {
  pack: Pack;
  kit: StyleKit | null;
  a11y: A11ySettings;
  perf: PerfMode;
  poweredBy: boolean;
  root?: HTMLElement;
  /** Preview mode: layers are absolutely positioned inside `root`. */
  contained?: boolean;
  mobile?: boolean;
  reducedMotion?: boolean;
  tier?: Tier;
  storage?: Storage | null;
  now?: () => number;
  /** Watch drawers/modals and hide decor while they are open (storefront only). */
  watchOverlays?: boolean;
  /** Mount each element in its own task so boot never makes one long task (storefront). */
  stagger?: boolean;
  onEvent?: (name: "degraded" | "mounted", detail?: unknown) => void;
  /** Promo ribbon and bar. Built in, except in the storefront core (glintfox-promo.js supplies it). */
  promo?: typeof mountRibbon;
}

const PAUSE_KEY = "glintfox:paused";

function safeStorage(): Storage | null {
  try {
    const s = window.localStorage;
    s.getItem("x");
    return s;
  } catch {
    return null;
  }
}

export class Scene {
  readonly o: SceneOptions;
  readonly ctx: SceneCtx;
  readonly tier: Tier;
  readonly staticMode: boolean;
  field: ParticleField | null = null;
  paused: boolean;
  private parts: Mounted[] = [];
  private controls: { destroy(): void; update(): void } | null = null;
  private destroyed = false;
  private cleanups: (() => void)[] = [];
  private safeCache: { t: number; boxes: Box[] } = { t: -Infinity, boxes: [] };
  private visible = true;
  private overlay = false;

  constructor(o: SceneOptions) {
    this.o = o;
    const doc = (o.root ?? document.body).ownerDocument;
    const root = o.root ?? doc.body;
    const storage = o.storage === undefined ? safeStorage() : o.storage;
    const contained = !!o.contained;
    const width = () => (contained ? root.clientWidth : doc.documentElement.clientWidth);
    const height = () => (contained ? root.clientHeight : innerHeight);
    const mobile = o.mobile ?? isMobileViewport(width());
    this.tier = o.tier ?? detectTier(o.perf, mobile);
    const reduced = o.reducedMotion ?? prefersReducedMotion();
    this.staticMode = reduced || o.a11y.motion === "always-static";
    this.paused = storage?.getItem(PAUSE_KEY) === "1";

    const mk = (cls: string) => {
      const n = doc.createElement("div");
      n.className = `${cls} gf-root gf-s-${o.pack.style}${this.staticMode ? " gf-static" : ""}${this.paused ? " gf-paused" : ""}`;
      n.setAttribute("aria-hidden", cls === "gf-ui" ? "false" : "true");
      return n;
    };
    const fx = mk("gf-fx");
    const pg = mk("gf-pg");
    const ui = mk("gf-ui");
    ui.removeAttribute("aria-hidden");

    this.ctx = {
      doc,
      root,
      fx,
      pg,
      ui,
      pack: o.pack,
      kit: o.kit,
      mobile,
      animate: () => !this.staticMode && !this.paused,
      width,
      height,
      toLayer: (r) => {
        const org = pg.getBoundingClientRect();
        const x = "left" in r ? r.left : r.x;
        const y = "top" in r ? r.top : r.y;
        const w = "width" in r ? r.width : r.w;
        const h = "height" in r ? r.height : r.h;
        return { x: x - org.left, y: y - org.top, w, h };
      },
      safe: () => {
        const t = performance.now();
        if (t - this.safeCache.t > 150) this.safeCache = { t, boxes: collectSafeBoxes(contained ? root : doc) };
        return this.safeCache.boxes;
      },
      find: (kind) => this.find(kind),
      now: o.now ?? Date.now,
      storage,
    };
  }

  private find(kind: "header" | "hero"): HTMLElement | null {
    const { root, doc } = this.ctx;
    const scope = this.o.contained ? root : doc;
    if (kind === "header") {
      for (const sel of HEADER_SELECTORS.split(",")) {
        const n = scope.querySelector<HTMLElement>(sel);
        if (n && n.getBoundingClientRect().height > 20) return n;
      }
      return null;
    }
    const marker = scope.querySelector<HTMLElement>("[data-glintfox-hero]");
    if (marker) return (marker.closest(".shopify-section") as HTMLElement) ?? marker.parentElement;
    const vw = this.ctx.width();
    const limit = this.ctx.height() * 1.5;
    for (const n of Array.from(scope.querySelectorAll<HTMLElement>(HERO_SELECTORS))) {
      if (n.closest(".gf-root")) continue;
      const r = n.getBoundingClientRect();
      if (r.height > 150 && r.width > vw * 0.5 && r.top + (this.o.contained ? 0 : pageScrollY(doc)) < limit) return n;
    }
    return null;
  }

  mount(): this {
    const { ctx, o } = this;
    const { doc, root, fx, pg, ui } = ctx;
    const el$ = o.pack.elements;
    const show = (e: { on: boolean; devices: { desktop: boolean; mobile: boolean } }) => e.on && onDevice(e.devices, ctx.mobile);
    injectCss(doc);
    if (o.contained) {
      root.classList.add("gf-in");
      if (getComputedStyle(root).position === "static") root.style.position = "relative";
    }
    root.append(fx, pg, ui);
    this.homePage();

    const motion = !this.staticMode;
    const particles = el$.particles;
    const cursor = el$.cursor.on && motion && !ctx.mobile && typeof matchMedia === "function" && matchMedia("(pointer:fine)").matches;
    if ((show(particles) && motion) || cursor) {
      const canvas = el(doc, "canvas", "", fx);
      canvas.setAttribute("aria-hidden", "true");
      const scale = TIER_SCALE[this.tier] * (ctx.mobile ? particles.mobileDensity / 100 : 1);
      this.field = new ParticleField(canvas, {
        shape: show(particles) ? particles.shape : "sparkles",
        image: particles.image,
        palette: o.pack.palette,
        density: show(particles) ? particles.density : 0,
        speed: particles.speed,
        size: particles.size,
        wind: particles.wind,
        opacity: particles.opacity,
        countScale: scale,
        dprCap: TIER_DPR[this.tier],
        kit: o.kit,
        safeBoxes: o.a11y.textSafe ? () => collectSafeBoxes(o.contained ? root : doc, TEXT_SELECTORS, 200) : undefined,
        onDegrade: () => o.onEvent?.("degraded", { tier: this.tier }),
      });
      this.field.resize(ctx.width(), ctx.height());
      if (!this.paused) this.field.start();
      if (cursor) {
        const move = throttle((e: PointerEvent) => {
          if (this.paused || !this.visible) return;
          const r = o.contained ? root.getBoundingClientRect() : { left: 0, top: 0 };
          this.field?.burst(e.clientX - r.left, e.clientY - r.top);
        }, 30);
        (o.contained ? root : window).addEventListener("pointermove", move as EventListener, { passive: true });
        this.cleanups.push(() => (o.contained ? root : window).removeEventListener("pointermove", move as EventListener));
      }
    }

    const kit = o.kit;
    const jobs: (() => Mounted)[] = [];
    if (kit) {
      injectCss(doc, `glintfox-css-${kit.id}`, kit.css);
      if (show(el$.header)) jobs.push(() => kit.mount.header(ctx, el$.header));
      if (show(el$.corners)) jobs.push(() => kit.mount.corners(ctx, el$.corners));
      if (show(el$.hero)) jobs.push(() => kit.mount.hero(ctx, el$.hero));
    }
    if (show(el$.badges)) jobs.push(() => mountBadges(ctx, el$.badges));
    const countdown = show(el$.ribbon) && !!el$.ribbon.endsAt;
    const promo = o.promo ?? (typeof __GLINTFOX_LEAN__ != "undefined" && __GLINTFOX_LEAN__ ? undefined : mountRibbon);
    if (show(el$.ribbon) && promo) jobs.push(() => promo(ctx, el$.ribbon));
    const run = (job: () => Mounted) => {
      if (this.destroyed) return;
      const part = job();
      if (this.paused) part.setPaused?.(true);
      this.parts.push(part);
    };
    if (o.stagger) jobs.forEach((job, i) => setTimeout(() => run(job), 16 * (i + 1)));
    else jobs.forEach(run);

    const animated = (motion && (!!this.field || (show(el$.header) && el$.header.twinkle))) || countdown;
    this.controls = mountControls(ctx, {
      pause: o.a11y.pauseControl && animated,
      paused: this.paused,
      onPause: (p) => this.setPaused(p),
      sound: { on: el$.sound.on, volume: el$.sound.volume },
      poweredBy: o.poweredBy,
    });

    // Keep geometry in sync without touching the theme's layout.
    const refresh = debounce(() => this.refresh(), 150);
    const onScroll = throttle(() => {
      this.safeCache.t = -Infinity;
      for (const p of this.parts) p.update();
      this.controls?.update();
    }, 250);
    const onVis = () => this.setVisible(!doc.hidden);
    addEventListener("resize", refresh);
    doc.addEventListener("visibilitychange", onVis);
    const offScroll = o.contained ? () => {} : onPageScroll(onScroll, doc);
    // Theme editor: sections are re-rendered in place.
    doc.addEventListener("shopify:section:load", refresh);
    doc.addEventListener("shopify:section:unload", refresh);
    this.cleanups.push(() => {
      removeEventListener("resize", refresh);
      offScroll();
      doc.removeEventListener("visibilitychange", onVis);
      doc.removeEventListener("shopify:section:load", refresh);
      doc.removeEventListener("shopify:section:unload", refresh);
    });
    // Late-loading images and fonts move the hero and product cards.
    if (doc.readyState !== "complete") {
      addEventListener("load", refresh, { once: true });
      this.cleanups.push(() => removeEventListener("load", refresh));
    }
    if (o.contained && typeof IntersectionObserver !== "undefined") {
      const io = new IntersectionObserver(([e]) => this.setVisible(e.isIntersecting));
      io.observe(root);
      this.cleanups.push(() => io.disconnect());
    }
    if (o.watchOverlays) this.watchOverlays();
    o.onEvent?.("mounted", { tier: this.tier, static: this.staticMode, particles: this.field?.targetCount ?? 0 });
    return this;
  }

  private watchOverlays(): void {
    const { doc, fx, pg } = this.ctx;
    let queued = false;
    const check = () => {
      queued = false;
      const open = isOverlayOpen(doc);
      if (open === this.overlay) return;
      this.overlay = open;
      fx.classList.toggle("gf-hide", open);
      pg.classList.toggle("gf-hide", open);
      this.syncRunning();
    };
    const queue = () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(check);
      }
    };
    const mo = new MutationObserver(queue);
    mo.observe(doc.documentElement, { attributes: true, subtree: true, attributeFilter: ["class", "open", "aria-hidden", "aria-modal"] });
    // Dialogs that slide or fade in are only "on screen" once their animation ends.
    const ends = ["transitionend", "animationend"];
    for (const e of ends) doc.addEventListener(e, queue, true);
    this.cleanups.push(() => {
      mo.disconnect();
      for (const e of ends) doc.removeEventListener(e, queue, true);
    });
    check();
  }

  /**
   * The page layer scrolls with the page, so it must sit inside whatever scrolls it. When a theme
   * scrolls a wrapper instead of the document, the layer moves into the wrapper, which becomes its
   * containing block (position: relative changes nothing in the wrapper's own layout).
   */
  private homePage(): void {
    const { doc, root, pg } = this.ctx;
    if (this.o.contained || root !== doc.body) return;
    resetScroller(doc);
    const host = scrollsInWrapper(doc) ? pageScroller(doc) : root;
    if (pg.parentElement === host) return;
    if (host !== root && /^(static)?$/.test(getComputedStyle(host).position)) {
      host.style.position = "relative";
      this.cleanups.push(() => host.style.removeProperty("position"));
    }
    host.append(pg);
  }

  refresh(): void {
    this.homePage();
    this.safeCache.t = -Infinity;
    this.field?.resize(this.ctx.width(), this.ctx.height());
    for (const p of this.parts) p.update();
    this.controls?.update();
  }

  private setVisible(v: boolean): void {
    this.visible = v;
    this.syncRunning();
  }

  private syncRunning(): void {
    if (!this.field) return;
    if (this.visible && !this.paused && !this.overlay) this.field.start();
    else this.field.pause();
  }

  setPaused(p: boolean): void {
    this.paused = p;
    this.ctx.storage?.setItem(PAUSE_KEY, p ? "1" : "0");
    for (const layer of [this.ctx.fx, this.ctx.pg, this.ctx.ui]) layer.classList.toggle("gf-paused", p);
    for (const part of this.parts) part.setPaused?.(p);
    this.syncRunning();
  }

  destroy(): void {
    this.destroyed = true;
    this.field?.stop();
    this.parts.forEach((p) => p.destroy());
    this.controls?.destroy();
    this.cleanups.forEach((f) => f());
    this.ctx.fx.remove();
    this.ctx.pg.remove();
    this.ctx.ui.remove();
    this.parts = [];
  }
}
