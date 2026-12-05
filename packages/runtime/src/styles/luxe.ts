import type { Prim } from "../art/prims";
import { color, lighten, darken, makeKit, pathEl, K } from "./base";

/** Luxe is always gold foil, whatever the occasion palette. */
const GOLD = "#c19a3f";

/** Small round details (berries, studs, dots): every arc in the path has a small radius. */
const isDots = (p: Prim) => {
  const radii = [...p.d.matchAll(/a([\d.]+) /g)].map((m) => Number(m[1]));
  return radii.length > 0 && radii.every((r) => r <= 4.5) && !/[LCQ]/.test(p.d);
};

/** Luxe / Elegant: gold-foil line art and small foil accents; ribbons and badges go dark with gold type. */
export default makeKit({
  id: "luxe",
  css: `.gf-s-luxe.gf-bd,.gf-rb.gf-s-luxe>div,.gf-s-luxe.gf-bar{background:linear-gradient(135deg,#1c1813,#2b2318 55%,#1c1813)!important;color:#ecd08f!important;font-family:Didot,'Bodoni 72','Playfair Display',Georgia,serif;font-weight:400;letter-spacing:.14em;text-transform:uppercase;box-shadow:inset 0 0 0 1px #c9a54a,inset 0 0 0 3px #1c1813,inset 0 0 0 4px rgba(201,165,74,.5),0 4px 14px rgba(0,0,0,.3)}.gf-s-luxe.gf-bar a{color:#ecd08f}`,
  snowVariant: 0,
  defs(pal, uid) {
    const m = GOLD;
    return (
      `<linearGradient id="${uid}g" x1="0" y1="0" x2="1" y2="1">` +
      `<stop offset="0" stop-color="${lighten(m, 0.45)}"/><stop offset=".45" stop-color="${m}"/>` +
      `<stop offset=".75" stop-color="${darken(m, 0.25)}"/><stop offset="1" stop-color="${lighten(m, 0.3)}"/></linearGradient>`
    );
  },
  prim(p, pal, uid) {
    const stroke = `url(#${uid}g)`;
    const extra = ' vector-effect="non-scaling-stroke"';
    if (p.glow) return pathEl(p, { fill: `url(#${uid}g)`, opacity: 0.95 });
    // Small solid details (berries, studs, dots) become foil.
    if (p.f !== undefined && !p.line && !p.tex && isDots(p) && (p.o ?? 1) > 0.6) return pathEl(p, { fill: `url(#${uid}g)`, opacity: 0.95 });
    // Fixed colors (wires, white highlights) become hairlines in the metal tone.
    const w = p.line ? Math.min(1.5, Math.max(0.9, (p.w ?? 2) * 0.35)) : 1.35;
    if (p.tex) return pathEl(p, { stroke, w: 1.2 * K(p), extra, opacity: 0.9 });
    return pathEl(p, { stroke, w, extra, opacity: typeof p.f === "string" || typeof p.s === "string" ? 0.5 : p.o });
  },
  canvas(ctx, p, path, pal, scale) {
    const m = GOLD;
    const g = ctx.createLinearGradient(0, 0, 100, 100);
    g.addColorStop(0, lighten(m, 0.45));
    g.addColorStop(0.5, m);
    g.addColorStop(1, darken(m, 0.2));
    ctx.strokeStyle = color(p.s, pal) === "#ffffff" ? "#ffffff" : g;
    ctx.lineWidth = 1.6 / scale;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(path);
  },
});
