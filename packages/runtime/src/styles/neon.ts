import { contrast, vivid } from "@glintfox/core";
import type { Prim } from "../art/prims";
import { color, lighten, makeKit, pathEl } from "./base";

/** Dark fixed colors (outlines, ink) would vanish as tubes; they take the accent instead. */
function tube(p: Prim, pal: string[]): string | null {
  if ((p.o ?? 1) < 0.45 || p.tex === "bokeh") return null;
  const c = color(p.s ?? p.f, pal);
  if (!c) return null;
  if (contrast(c, "#000000") >= 3) return c;
  const accent = pal[2] ?? pal[1];
  return accent && contrast(accent, "#000000") >= 3 ? accent : "#7df9ff";
}

/** Neon / Glow: every shape becomes a bright glowing tube with a white-hot core. */
export default makeKit({
  id: "neon",
  css: `.gf-s-neon.gf-bd,.gf-s-neon.gf-bar,.gf-rb.gf-s-neon>div{background:#120d24!important;color:#fff!important;text-shadow:0 0 4px rgba(255,255,255,.8),0 0 12px #ff4fd8;box-shadow:0 0 0 2px #ff4fd8,0 0 14px #ff4fd8,inset 0 0 12px rgba(255,79,216,.35)}.gf-s-neon.gf-bar a{color:#7df9ff}`,
  snowVariant: 0,
  palette: (pal) => pal.map((c) => vivid(lighten(c, 0.12), 0.45)),
  defs: (_pal, uid) =>
    `<filter id="${uid}g" x="-25%" y="-25%" width="150%" height="150%"><feGaussianBlur in="SourceGraphic" stdDeviation="1.6" result="a"/>` +
    `<feGaussianBlur in="SourceGraphic" stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="a"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`,
  group: (uid) => ` filter="url(#${uid}g)"`,
  prim(p, pal) {
    const c = tube(p, pal);
    if (!c) return "";
    const w = p.line ? Math.min(3, Math.max(1.4, (p.w ?? 2) * 0.6)) : 1.8;
    return (
      pathEl(p, { stroke: c, w, fill: p.glow ? c : "none", extra: ' vector-effect="non-scaling-stroke"', opacity: 1 }) +
      pathEl({ ...p, c: undefined, st: undefined }, { stroke: lighten(c, 0.7), w: w * 0.4, extra: ' vector-effect="non-scaling-stroke"', opacity: 0.9 })
    );
  },
  canvas(ctx, p, path, pal, scale) {
    const c = tube(p, pal);
    if (!c) return;
    ctx.shadowColor = c;
    ctx.shadowBlur = 8 * scale;
    ctx.strokeStyle = c;
    ctx.lineWidth = 2.4 / scale;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(path);
    ctx.shadowBlur = 0;
    ctx.strokeStyle = lighten(c, 0.7);
    ctx.lineWidth = 1 / scale;
    ctx.stroke(path);
  },
});
