import { OCCASION_MOTIFS, type HeaderEl } from "@glintfox/core";

import { blockedRanges, PAD } from "../safezones";
import { hanger } from "./hang";
import { el, type Mounted, type SceneCtx } from "./types";

/** Garland / string lights / bunting / icicles hanging from the page top or the header's bottom edge. */
export function mountHeader(s: SceneCtx, cfg: HeaderEl): Mounted {
  const h = hanger(s, cfg.scroll, cfg.anchor === "header");
  const host = el(s.doc, "div", "gf-hd", h.layer);
  const motifs = OCCASION_MOTIFS[s.pack.occasion];
  const left = () => (s.root === s.doc.body ? 0 : s.root.getBoundingClientRect().left);
  let lastKey = "";
  let size = "";

  /** Moves the garland to the hang line: cheap enough to run every frame while scrolling. */
  function place(): number | null {
    const y = h.line();
    const o = h.origin();
    // Positioned by transform, so following a sticky header never counts as layout shift.
    host.style.cssText = `${size};transform:translate(${Math.round(left() - o.x)}px,${Math.round((y ?? 0) - o.y)}px)${y == null ? ";visibility:hidden" : ""}`;
    return y;
  }

  function update() {
    if (!s.kit) return;
    h.reset();
    const W = s.width();
    const H = Math.round((30 + cfg.size * 0.5) * (s.mobile ? 0.75 : 1));
    size = `width:${W}px;height:${H}px`;
    const y = place();
    if (y == null) return;
    // Below the header, controls that end at its bottom edge only reach in with their padding
    // (PAD): they are not covered, so the band starts past that.
    const safe = blockedRanges(s.safe(), y + (h.atHeader() ? PAD + 1 : 0), y + H, left());
    const key = `${W}|${H}|${safe.map((r) => r.map(Math.round).join("-")).join(",")}|${s.animate()}`;
    if (key === lastKey) return;
    lastKey = key;
    host.innerHTML = s.kit.svg(s.kit.header(cfg.kind, W, H, motifs, { seed: 11, safe, twinkle: cfg.twinkle }), s.pack.palette, { w: W, h: H });
  }

  update();
  const stop = h.follow(place);
  return {
    update,
    destroy() {
      stop();
      host.remove();
    },
  };
}
