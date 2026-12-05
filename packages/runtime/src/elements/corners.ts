import { OCCASION_MOTIFS, type CornersEl } from "@glintfox/core";
import { intersects, PAD } from "../safezones";
import { el, type Mounted, type SceneCtx } from "./types";

const FLIP: Record<string, string> = { tl: "", tr: "scaleX(-1)", bl: "scaleY(-1)", br: "scale(-1,-1)" };

/** Corner sprays (fixed to the viewport) and an optional thin page frame. */
export function mountCorners(s: SceneCtx, cfg: CornersEl): Mounted {
  const motifs = OCCASION_MOTIFS[s.pack.occasion];
  const nodes = cfg.positions.map((pos) => {
    const n = el(s.doc, "div", "gf-cn", s.fx);
    n.dataset.pos = pos;
    return n;
  });
  const frame = cfg.frame ? el(s.doc, "div", "gf-fr", s.fx) : null;
  let lastSize = -1;
  let lastFrame = "";
  let settle: ReturnType<typeof setTimeout> | undefined;

  // Sticky headers often finish sliding in or out after the last scroll event: look again once they settle.
  function update() {
    layout();
    clearTimeout(settle);
    if (cfg.positions.some((p) => p[0] === "t")) settle = setTimeout(layout, 600);
  }

  function layout() {
    if (!s.kit && !cfg.image) return;
    const full = Math.round((60 + cfg.size * 1.4) * (s.mobile ? 0.6 : 1));
    const W = s.width();
    const H = s.height();
    const safe = s.safe();
    const rootR = s.root.getBoundingClientRect();
    const ox = s.root === s.doc.body ? 0 : rootR.left;
    const oy = s.root === s.doc.body ? 0 : rootR.top;
    // Top corners hang just below the header while it is on screen (on most themes its
    // corners hold the logo, menu and cart icon), then move up to the very top once it scrolls away.
    const hb = (s.find("header")?.getBoundingClientRect().bottom ?? 0) - oy;
    const top = hb > 0 && hb < H * 0.4 ? Math.round(hb) : 0;
    if (full !== lastSize) {
      lastSize = full;
      for (const n of nodes) {
        n.innerHTML = cfg.image ? `<img src="${cfg.image}" alt="" loading="lazy" decoding="async">` : s.kit!.svg(s.kit!.corner(100, motifs), s.pack.palette, { w: full, h: full, vb: "0 0 100 100" });
      }
    }
    for (const n of nodes) {
      const pos = n.dataset.pos!;
      // Shrink a corner until it clears every safe zone (cart icon, nav, sticky add-to-cart); hide if it can't.
      let size = full;
      const place = (sz: number) => ({
        x: ox + (pos[1] === "l" ? 0 : W - sz),
        y: oy + (pos[0] === "t" ? top : H - sz),
        w: sz,
        h: sz,
      });
      // Hanging below the header, ignore controls that end at its bottom edge and reach in only with their padding.
      const near = top && pos[0] === "t" ? safe.filter((b) => b.y + b.h > oy + top + PAD + 1) : safe;
      while (size >= 40 && near.some((b) => intersects(place(size), b))) size -= 12;
      const ok = size >= 40;
      // Always laid out at full size at the edge; moving and shrinking are transforms so they never count as layout shift.
      const origin = `${pos[0] === "t" ? "top" : "bottom"} ${pos[1] === "l" ? "left" : "right"}`;
      const dy = pos[0] === "t" && top ? `translateY(${top}px) ` : "";
      n.style.cssText = `width:${full}px;height:${full}px;${pos[0] === "t" ? "top:0" : "top:auto;bottom:0"};${pos[1] === "l" ? "left:0" : "left:auto;right:0"};transform:${dy}scale(${(size / full).toFixed(3)});transform-origin:${origin};${ok ? "" : "display:none"}`;
      const art = n.firstElementChild as HTMLElement | null;
      if (art && FLIP[pos]) art.style.transform = FLIP[pos];
    }
    if (frame && s.kit) {
      const key = `${W}x${H}`;
      if (key !== lastFrame) {
        lastFrame = key;
        frame.style.cssText = `inset:0`;
        frame.innerHTML = s.kit.svg(s.kit.frame(W, H, motifs), s.pack.palette, { w: W, h: H });
      }
    }
  }

  update();
  return {
    update,
    destroy() {
      clearTimeout(settle);
      nodes.forEach((n) => n.remove());
      frame?.remove();
    },
  };
}
