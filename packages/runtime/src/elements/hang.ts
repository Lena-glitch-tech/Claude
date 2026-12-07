import { onPageScroll, pageScrollY } from "../scroller";
import type { SceneCtx } from "./types";

/**
 * Where the garland and top corners hang, and how they behave while shoppers scroll.
 *
 * "stay": fixed layer. Just below the header while it is on screen, else at the top of
 *   the screen. Moved every frame while the page scrolls, and for a moment after (sticky
 *   headers finish sliding in or out after the last scroll event), so it never trails
 *   behind the header.
 * "away": page layer, where the header's bottom edge is with the page at the top, so it
 *   scrolls off with the page. A stuck header says nothing about where that is, so a
 *   header that can stick is measured only with the page at the top.
 *
 * Inside a container (admin previews) nothing scrolls past the decor: always "stay".
 */
export interface Hanger {
  away: boolean;
  /** The layer to render into. */
  layer: HTMLElement;
  /** Viewport position of the layer's origin. */
  origin(): { x: number; y: number };
  /** Viewport y of the hang line, or null while unknown ("away", loaded scrolled down under a sticky header). */
  line(): number | null;
  /** True when the line is the header's bottom edge (not the top of the screen or page). */
  atHeader(): boolean;
  /** Look the header up again (theme editor re-renders, late layout). */
  reset(): void;
  /** Calls `fn` every frame while the page scrolls ("stay" only). Returns a stop function. */
  follow(fn: () => void): () => void;
}

export function hanger(s: SceneCtx, mode: "stay" | "away" | undefined, fromHeader: boolean): Hanger {
  const body = s.root === s.doc.body;
  const away = mode === "away" && body;
  let anchor: HTMLElement | null | undefined;
  let canStick = false;
  let natural: number | null = null; // "away": document y of the line with the page at the top
  let onHeader = false;

  const header = () => {
    if (anchor === undefined || (anchor && !anchor.isConnected)) {
      anchor = fromHeader ? s.find("header") : null;
      canStick = false;
      for (let n: HTMLElement | null = anchor; n && n !== s.doc.body; n = n.parentElement) {
        if (/sticky|fixed/.test(getComputedStyle(n).position)) canStick = true;
      }
    }
    return anchor;
  };
  const rootTop = () => (body ? 0 : s.root.getBoundingClientRect().top);

  return {
    away,
    layer: away ? s.pg : s.fx,
    origin() {
      if (away) {
        const r = s.pg.getBoundingClientRect();
        return { x: r.left, y: r.top };
      }
      if (body) return { x: 0, y: 0 };
      const r = s.root.getBoundingClientRect();
      return { x: r.left, y: r.top };
    },
    line() {
      const h = header();
      const hb = h?.getBoundingClientRect().bottom;
      if (away) {
        const sy = pageScrollY(s.doc);
        if (sy <= 1 || !canStick) {
          // With no header (or "top of the page"), the page's own top edge.
          natural = (hb ?? s.root.getBoundingClientRect().top) + sy;
          onHeader = hb != null;
        }
        return natural == null ? null : natural - sy;
      }
      const top = rootTop();
      onHeader = hb != null && hb > top;
      return onHeader ? hb! : top;
    },
    atHeader: () => onHeader,
    reset() {
      anchor = undefined;
    },
    follow(fn) {
      if (away || !body) return () => {};
      let raf = 0;
      let until = 0;
      const tick = () => {
        fn();
        raf = performance.now() < until ? requestAnimationFrame(tick) : 0;
      };
      const kick = () => {
        until = performance.now() + 700;
        if (!raf) raf = requestAnimationFrame(tick);
      };
      const off = onPageScroll(kick, s.doc);
      return () => {
        off();
        cancelAnimationFrame(raf);
      };
    },
  };
}
