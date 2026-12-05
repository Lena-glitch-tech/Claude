import { contrast } from "@glintfox/core";
import { color, makeKit, pathEl } from "./base";
import type { Prim } from "../art/prims";

/** The darkest palette color carries the line; the accent is used sparingly. */
const inkOf = (pal: string[]) => [...pal].sort((a, b) => contrast(b, "#ffffff") - contrast(a, "#ffffff"))[0];
const accentOf = (pal: string[]) => (pal[2] && contrast(pal[2], "#ffffff") >= 1.6 ? pal[2] : inkOf(pal));

/** Shading, highlights and white details disappear; everything else becomes one clean line. */
function lineColor(p: Prim, pal: string[]): string | null {
  if ((p.o ?? 1) < 0.5 || p.tex === "bokeh") return null;
  const seen = (c: string | undefined) => (c && contrast(c, "#ffffff") >= 1.25 ? c : undefined);
  const c = seen(color(p.f, pal)) ?? seen(color(p.s, pal));
  if (!c) return null;
  return p.f === 2 || p.s === 2 ? accentOf(pal) : inkOf(pal);
}

/** Minimal: single-weight line art in two colors, lots of white space. */
export default makeKit({
  id: "minimal",
  css: `.gf-s-minimal.gf-bd,.gf-s-minimal.gf-bar,.gf-rb.gf-s-minimal>div{box-shadow:none;border-radius:2px;font-weight:500;letter-spacing:.06em}.gf-s-minimal.gf-bar{box-shadow:0 1px 0 rgba(0,0,0,.08)}`,
  snowVariant: 0,
  defs: () => "",
  prim(p, pal) {
    const c = lineColor(p, pal);
    if (!c) return "";
    return pathEl(p, { stroke: c, w: p.glow ? 2 : 1.3, extra: ' vector-effect="non-scaling-stroke"', opacity: 1, fill: p.glow ? c : "none" });
  },
  canvas(ctx, p, path, pal, scale) {
    const c = lineColor(p, pal);
    if (!c) return;
    ctx.strokeStyle = c;
    ctx.lineWidth = 1.4 / scale;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(path);
  },
});
