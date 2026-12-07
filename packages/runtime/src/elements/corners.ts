import { OCCASION_MOTIFS, type CornersEl } from "@glintfox/core";
import { intersects, PAD } from "../safezones";
import { pageScrollY } from "../scroller";
import { hanger } from "./hang";
import { el, type Mounted, type SceneCtx } from "./types";

const FLIP: Record<string, string> = { tl: "", tr: "scaleX(-1)", bl: "scaleY(-1)", br: "scale(-1,-1)" };

/**
 * Corner sprays and an optional thin frame. "stay": on screen, top corners just below the
 * header while it shows. "away": around the first screen of the page, scrolling off with it.
 */
export function mountCorners(s: SceneCtx, cfg: CornersEl): Mounted {
  const motifs = OCCASION_MOTIFS[s.pack.occasion];
  const h = hanger(s, cfg.scroll, true);
  const nodes = cfg.positions.map((pos) => {
    const n = el(s.doc, "div", "gf-cn", h.layer);
    n.dataset.pos = pos;
    return n;
  });
  const frame = cfg.frame ? el(s.doc, "div", "gf-fr", h.layer) : null;
  let lastSize = -1;
  let lastFrame = "";
  let full = 0;
  const scale = new Map<HTMLElement, number>();

  /** Top of the area the corners frame (viewport y), with the page at the top for "away". */
  const areaTop = () => (s.root === s.doc.body ? (h.away ? -pageScrollY(s.doc) : 0) : s.root.getBoundingClientRect().top);

  /** Viewport y of the top corners: below the header if it is on screen and not too tall. */
  function topLine(): number | null {
    const y = h.line();
    if (y == null) return null;
    const top = areaTop();
    return h.atHeader() && y - top < s.height() * 0.4 ? y : top;
  }

  /** Puts every corner in place at its current scale: cheap enough to run every frame while scrolling. */
  function place(): number | null {
    const W = s.width();
    const H = s.height();
    const o = h.origin();
    const left = s.root === s.doc.body ? 0 : s.root.getBoundingClientRect().left;
    const top = topLine();
    for (const n of nodes) {
      const pos = n.dataset.pos!;
      const k = scale.get(n) ?? 1;
      const x = left + (pos[1] === "l" ? 0 : W - full);
      const y = pos[0] === "t" ? (top ?? 0) : areaTop() + H - full;
      // Laid out at full size in the layer's corner; moving and shrinking are transforms so they never count as layout shift.
      const origin = `${pos[0] === "t" ? "top" : "bottom"} ${pos[1] === "l" ? "left" : "right"}`;
      n.style.cssText = `width:${full}px;height:${full}px;transform:translate(${Math.round(x - o.x)}px,${Math.round(y - o.y)}px) scale(${k.toFixed(3)});transform-origin:${origin};${k && (top != null || pos[0] === "b") ? "" : "display:none"}`;
    }
    return top;
  }

  function update() {
    if (!s.kit && !cfg.image) return;
    h.reset();
    full = Math.round((60 + cfg.size * 1.4) * (s.mobile ? 0.6 : 1));
    if (full !== lastSize) {
      lastSize = full;
      for (const n of nodes) {
        n.innerHTML = cfg.image ? `<img src="${cfg.image}" alt="" loading="lazy" decoding="async">` : s.kit!.svg(s.kit!.corner(100, motifs), s.pack.palette, { w: full, h: full, vb: "0 0 100 100" });
        const art = n.firstElementChild as HTMLElement | null;
        if (art && FLIP[n.dataset.pos!]) art.style.transform = FLIP[n.dataset.pos!];
      }
    }
    const W = s.width();
    const H = s.height();
    const left = s.root === s.doc.body ? 0 : s.root.getBoundingClientRect().left;
    const top = topLine();
    const safe = s.safe();
    for (const n of nodes) {
      const pos = n.dataset.pos!;
      const isTop = pos[0] === "t";
      // Shrink a corner until it clears every safe zone (cart icon, nav, sticky add-to-cart); hide if it can't.
      // Hanging below the header, ignore controls that end at its bottom edge and reach in only with their padding.
      const near = isTop && top != null && h.atHeader() ? safe.filter((b) => b.y + b.h > top + PAD + 1) : safe;
      const box = (sz: number) => ({ x: left + (pos[1] === "l" ? 0 : W - sz), y: isTop ? (top ?? 0) : areaTop() + H - sz, w: sz, h: sz });
      let size = full;
      while (size >= 40 && near.some((b) => intersects(box(size), b))) size -= 12;
      scale.set(n, size >= 40 ? size / full : 0);
    }
    place();
    if (frame && s.kit) {
      const key = `${W}x${H}`;
      if (key !== lastFrame) {
        lastFrame = key;
        frame.innerHTML = s.kit.svg(s.kit.frame(W, H, motifs), s.pack.palette, { w: W, h: H });
      }
      const o = h.origin();
      frame.style.cssText = `width:${W}px;height:${H}px;transform:translate(${Math.round(left - o.x)}px,${Math.round(areaTop() - o.y)}px)`;
    }
  }

  update();
  const stop = h.follow(place);
  return {
    update,
    destroy() {
      stop();
      nodes.forEach((n) => n.remove());
      frame?.remove();
    },
  };
}
