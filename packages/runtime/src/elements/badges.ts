import { readableOn, type BadgesEl } from "@festoon/core";
import { debounce } from "../env";
import { el, type Mounted, type SceneCtx } from "./types";

const CARD = ".card-wrapper,.product-card,.product-item,.grid-product,.card,.grid__item,li,article";
const MAX_BADGES = 60;

/**
 * Product-card badges. Which products get which text is decided in the
 * admin at publish time (`items`), so no product data is fetched here.
 * Badges are positioned over the card image in the page layer; the theme's
 * own DOM is never modified.
 */
export function mountBadges(s: SceneCtx, cfg: BadgesEl): Mounted {
  const items = Object.entries(cfg.items);
  const nodes: HTMLElement[] = [];
  const bg = s.pack.palette[0];
  const fg = readableOn(bg);
  let mo: MutationObserver | null = null;

  function update() {
    nodes.splice(0).forEach((n) => n.remove());
    if (!items.length) return;
    const seen = new Set<Element>();
    for (const [handle, text] of items) {
      const links = s.root.querySelectorAll<HTMLAnchorElement>(`a[href*="/products/${CSS.escape(handle)}"]`);
      for (const a of Array.from(links)) {
        if (nodes.length >= MAX_BADGES) return;
        const path = a.pathname || "";
        if (!new RegExp(`/products/${handle.replace(/[-]/g, "\\-")}/?$`).test(path)) continue;
        const card = a.closest(CARD) ?? a;
        if (seen.has(card)) continue;
        seen.add(card);
        const media = (card.querySelector("img")?.parentElement ?? card) as HTMLElement;
        const r = media.getBoundingClientRect();
        if (r.width < 60 || r.height < 40) continue;
        const b = s.toLayer(r);
        const n = el(s.doc, "div", `fe-bd fe-s-${s.pack.style}`, s.pg);
        n.textContent = text || cfg.text;
        n.style.cssText = `left:${Math.round(b.x + 8)}px;top:${Math.round(b.y + 8)}px;background:${bg};color:${fg}`;
        nodes.push(n);
      }
    }
  }

  update();
  const deb = debounce(update, 300);
  if (typeof MutationObserver !== "undefined") {
    // Infinite scroll / filtering re-renders product grids.
    mo = new MutationObserver((recs) => {
      if (recs.some((r) => !(r.target as Element).closest?.(".fe-pg,.fe-fx,.fe-ui"))) deb();
    });
    mo.observe(s.root.querySelector("main") ?? s.root, { childList: true, subtree: true });
  }
  return {
    update: deb,
    destroy() {
      mo?.disconnect();
      nodes.forEach((n) => n.remove());
    },
  };
}
