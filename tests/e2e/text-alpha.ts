import type { Frame, Page } from "@playwright/test";

/**
 * Worst particle alpha (0–255) under visible theme text over 30 frames, each sampled after
 * the particle field has drawn. `scroll` px are scrolled before every frame. Works on a
 * page or on a frame (the admin placement editor's iframe), and with a canvas that fills
 * the viewport (storefront) or a container (contained previews): text is sampled where it
 * lies on the canvas.
 */
export async function alphaUnderText(target: Page | Frame, scroll = 0) {
  // Layout settled: fonts and images in, so text boxes are where they will stay.
  await target.waitForFunction(() => document.readyState === "complete");
  await target.evaluate(() => document.fonts.ready);
  await target.waitForTimeout(1000);
  return target.evaluate(async (step) => {
    const c = document.querySelector<HTMLCanvasElement>(".gf-fx canvas")!;
    const g = c.getContext("2d")!;
    let worst = { alpha: 0, el: "", frame: -1 };
    for (let f = 0; f < 30; f++) {
      if (step) scrollBy(0, step);
      await new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
      // Theme text a shopper can see. Not: hidden text (Dawn's closed search box is opacity:0),
      // or Glintfox's own controls, which sit above the canvas on their own background.
      const cr = c.getBoundingClientRect();
      const k = c.width / cr.width;
      for (const el of document.querySelectorAll("h1, h2, h3, p, .header__menu-item, button, .price")) {
        const r = el.getBoundingClientRect();
        if (r.width < 4 || r.left < cr.left || r.right > cr.right || r.top < cr.top || r.bottom > cr.bottom || el.closest(".gf-root") || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
        const d = g.getImageData((r.left - cr.left) * k, (r.top - cr.top) * k, Math.max(1, r.width * k), Math.max(1, r.height * k)).data;
        for (let i = 3; i < d.length; i += 4) if (d[i] > worst.alpha) worst = { alpha: d[i], el: `${el.tagName.toLowerCase()}.${el.className}`, frame: f };
      }
    }
    return worst;
  }, scroll);
}
