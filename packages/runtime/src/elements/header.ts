import { OCCASION_MOTIFS, type HeaderEl } from "@glintfox/core";

import { blockedRanges, PAD } from "../safezones";
import { el, px, type Mounted, type SceneCtx } from "./types";

/** Garland / string lights / bunting / icicles hanging from the page top or the header's bottom edge. */
export function mountHeader(s: SceneCtx, cfg: HeaderEl): Mounted {
  const host = el(s.doc, "div", "gf-hd", s.pg);
  const motifs = OCCASION_MOTIFS[s.pack.occasion];
  let lastKey = "";

  function update() {
    if (!s.kit) return;
    const W = s.width();
    const H = Math.round((30 + cfg.size * 0.5) * (s.mobile ? 0.75 : 1));
    const anchor = cfg.anchor === "header" ? s.find("header") : null;
    const ar = anchor?.getBoundingClientRect();
    const vpTop = ar ? ar.bottom : s.root.getBoundingClientRect().top;
    const box = s.toLayer({ x: s.root === s.doc.body ? 0 : s.root.getBoundingClientRect().left, y: vpTop, w: W, h: H });
    // Below the header, controls that end at its bottom edge only reach in with their padding
    // (PAD): they are not covered, so the band starts past that.
    const safe = blockedRanges(s.safe(), vpTop + (ar ? PAD + 1 : 0), vpTop + H, s.root === s.doc.body ? 0 : s.root.getBoundingClientRect().left);
    const key = `${W}|${H}|${Math.round(box.y)}|${safe.map((r) => r.map(Math.round).join("-")).join(",")}|${s.animate()}`;
    if (key === lastKey) return;
    lastKey = key;
    host.style.cssText = px(box);
    host.innerHTML = s.kit.svg(
      s.kit.header(cfg.kind, W, H, motifs, { seed: 11, safe, twinkle: cfg.twinkle }),
      s.pack.palette,
      { w: W, h: H },
    );
  }

  update();
  return { update, destroy: () => host.remove() };
}
