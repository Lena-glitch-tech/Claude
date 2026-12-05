import { OCCASION_MOTIFS, type HeroEl } from "@glintfox/core";
import { el, px, type Mounted, type SceneCtx } from "./types";

/** Festive frame drawn over the edges of the theme's hero banner. */
export function mountHero(s: SceneCtx, cfg: HeroEl): Mounted {
  const host = el(s.doc, "div", "gf-hero", s.pg);
  const motifs = OCCASION_MOTIFS[s.pack.occasion];
  let ro: ResizeObserver | null = null;
  let target: HTMLElement | null = null;
  let last = "";

  function findTarget(): HTMLElement | null {
    if (cfg.selector) {
      try {
        const n = s.doc.querySelector<HTMLElement>(cfg.selector);
        if (n) return n;
      } catch {
        /* invalid selector: fall back to auto-detect */
      }
    }
    return s.find("hero");
  }

  function update() {
    const t = findTarget();
    if (t !== target) {
      ro?.disconnect();
      target = t;
      if (t && typeof ResizeObserver !== "undefined") {
        ro = new ResizeObserver(() => update());
        ro.observe(t);
      }
    }
    if (!target || !s.kit) {
      host.style.display = "none";
      return;
    }
    const r = target.getBoundingClientRect();
    const box = s.toLayer(r);
    const key = `${Math.round(box.x)},${Math.round(box.y)},${Math.round(box.w)},${Math.round(box.h)}`;
    if (key === last) return;
    last = key;
    host.style.cssText = px(box);
    host.innerHTML = box.w > 80 && box.h > 80 ? s.kit.svg(s.kit.heroFrame(box.w, box.h, motifs), s.pack.palette, { w: box.w, h: box.h }) : "";
  }

  update();
  return {
    update,
    destroy() {
      ro?.disconnect();
      host.remove();
    },
  };
}
