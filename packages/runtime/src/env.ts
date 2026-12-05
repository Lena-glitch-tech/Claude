import type { PerfMode } from "@glintfox/core";

export type Tier = "low" | "mid" | "high";

/** Particle count multiplier per device tier. */
export const TIER_SCALE: Record<Tier, number> = { low: 0.35, mid: 0.65, high: 1 };
/** Canvas devicePixelRatio cap per tier (retina canvases are 4× the pixels). */
export const TIER_DPR: Record<Tier, number> = { low: 1, mid: 1.5, high: 2 };

interface NavLike {
  hardwareConcurrency?: number;
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

/**
 * Coarse device tier from what the browser exposes. Safari reports neither
 * deviceMemory nor (reliably) cores, so measured FPS (see ParticleField)
 * is the real safety net.
 */
export function detectTier(perf: PerfMode, mobile: boolean, nav: NavLike = navigator as NavLike): Tier {
  if (perf === "saver") return "low";
  if (perf === "full") return "high";
  const cores = nav.hardwareConcurrency ?? 4;
  const mem = nav.deviceMemory ?? 4;
  if (nav.connection?.saveData || cores <= 2 || mem <= 2) return "low";
  if (mobile || cores <= 4 || mem <= 4) return "mid";
  return "high";
}

export const prefersReducedMotion = (): boolean =>
  typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Dawn and most OS 2.0 themes switch to their mobile layout below 750px. */
export const isMobileViewport = (w: number = innerWidth): boolean => w < 750;

export function whenIdle(cb: () => void, timeout = 2000): void {
  const run = () => {
    const ric = (window as unknown as { requestIdleCallback?: (f: () => void, o?: { timeout: number }) => number }).requestIdleCallback;
    if (ric) ric(cb, { timeout });
    else setTimeout(cb, 200);
  };
  if (document.readyState === "complete") run();
  else addEventListener("load", run, { once: true });
}

export function throttle<T extends unknown[]>(fn: (...a: T) => void, ms: number): (...a: T) => void {
  let last = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...a: T) => {
    const now = Date.now();
    clearTimeout(timer);
    if (now - last >= ms) {
      last = now;
      fn(...a);
    } else {
      timer = setTimeout(() => {
        last = Date.now();
        fn(...a);
      }, ms - (now - last));
    }
  };
}

export function debounce<T extends unknown[]>(fn: (...a: T) => void, ms: number): (...a: T) => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return (...a: T) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...a), ms);
  };
}
