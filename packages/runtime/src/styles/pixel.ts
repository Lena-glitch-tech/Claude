import { darken, hexToRgb } from "@glintfox/core";
import type { Prim } from "../art/prims";
import { canvasPlain, color, makeKit, pathEl } from "./base";

const OUTLINE_DARKEN = 0.6;

/** Every color the primitives can paint with, so anti-aliased pixels snap back to the palette. */
function inks(prims: Prim[], pal: string[]): string[] {
  const out = new Set(pal);
  for (const p of prims) for (const c of [p.f, p.s]) if (typeof c === "string" && c.startsWith("#")) out.add(c);
  return [...out].filter((c) => /^#[0-9a-f]{6}$/i.test(c));
}

function nearest(r: number, g: number, b: number, list: [string, number[]][]): string {
  let best = list[0][0];
  let bd = Infinity;
  for (const [hex, [R, G, B]] of list) {
    const d = (r - R) ** 2 * 0.3 + (g - G) ** 2 * 0.59 + (b - B) ** 2 * 0.11;
    if (d < bd) {
      bd = d;
      best = hex;
    }
  }
  return best;
}

/** Draws primitives into a cols×rows grid and returns one snapped color (or "") per cell. */
function raster(prims: Prim[], pal: string[], x0: number, y0: number, cell: number, cols: number, rows: number): string[] | null {
  if (typeof document === "undefined") return null;
  const cv = document.createElement("canvas");
  cv.width = cols;
  cv.height = rows;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.setTransform(1 / cell, 0, 0, 1 / cell, -x0 / cell, -y0 / cell);
  for (const p of prims) {
    if ((p.o ?? 1) < 0.35 || (p.tex && p.f === undefined && p.s === undefined)) continue;
    ctx.save();
    // Lines thinner than a pixel would vanish: give them at least one cell.
    canvasPlain(ctx, { ...p, w: Math.max(p.w ?? 2, cell * 0.7) }, new Path2D(p.d), pal, 1 / cell);
    ctx.restore();
  }
  const data = ctx.getImageData(0, 0, cols, rows).data;
  const list = inks(prims, pal).map((h): [string, number[]] => [h, hexToRgb(h)]);
  const out: string[] = new Array(cols * rows).fill("");
  for (let i = 0; i < cols * rows; i++) {
    if (data[i * 4 + 3] >= 120) out[i] = nearest(data[i * 4], data[i * 4 + 1], data[i * 4 + 2], list);
  }
  // A dark outline around the sprite, like classic 8-bit art.
  const filled = out.slice();
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (filled[y * cols + x]) continue;
      const n = (x > 0 && filled[y * cols + x - 1]) || (x < cols - 1 && filled[y * cols + x + 1]) || (y > 0 && filled[(y - 1) * cols + x]) || (y < rows - 1 && filled[(y + 1) * cols + x]);
      if (n) out[y * cols + x] = darken(n, OUTLINE_DARKEN);
    }
  }
  return out;
}

/** Pixel Art: shapes are rasterised onto a coarse grid and redrawn as crisp square pixels. */
export default makeKit({
  id: "pixel",
  css: `.gf-s-pixel.gf-bd,.gf-s-pixel.gf-bar,.gf-rb.gf-s-pixel>div{font-family:'Press Start 2P','VT323','Courier New',monospace;font-size:11px;letter-spacing:.04em;border-radius:0;box-shadow:3px 0 0 #1d1d1f,-3px 0 0 #1d1d1f,0 3px 0 #1d1d1f,0 -3px 0 #1d1d1f,6px 6px 0 rgba(0,0,0,.25)}`,
  snowVariant: 0,
  defs: () => "",
  prim(p, pal) {
    return pathEl(p, { fill: p.line ? "none" : color(p.f, pal), stroke: color(p.s, pal), w: p.w ?? 2 });
  },
  canvas: (ctx, p, path, pal, scale) => canvasPlain(ctx, p, path, pal, scale),
  svg(prims, pal, o, fallback) {
    const [vx, vy, vw, vh] = (o.vb ?? `0 0 ${o.w} ${o.h}`).split(/[\s,]+/).map(Number);
    const px = Math.min(5, Math.max(2, Math.min(o.w, o.h) / 28));
    const cell = (px * vw) / o.w;
    const cols = Math.ceil(vw / cell) + 2;
    const rows = Math.ceil(vh / cell) + 2;
    const x0 = vx - cell;
    const y0 = vy - cell;
    const grid = raster(prims, pal, x0, y0, cell, cols, rows);
    if (!grid) return fallback(prims);
    const paths: Record<string, string> = {};
    const r = (n: number) => Math.round(n * 100) / 100;
    for (let y = 0; y < rows; y++) {
      let x = 0;
      while (x < cols) {
        const c = grid[y * cols + x];
        let run = 1;
        while (x + run < cols && grid[y * cols + x + run] === c) run++;
        if (c) paths[c] = (paths[c] ?? "") + `M${r(x0 + x * cell)} ${r(y0 + y * cell)}h${r(run * cell)}v${r(cell)}h${r(-run * cell)}Z`;
        x += run;
      }
    }
    let body = "";
    for (const c in paths) body += `<path d="${paths[c]}" fill="${c}"/>`;
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${o.w}" height="${o.h}" aria-hidden="true" focusable="false"` +
      ` overflow="visible" shape-rendering="crispEdges"${o.cls ? ` class="${o.cls}"` : ""}>${body}</svg>`
    );
  },
  paint(ctx, prims, pal, _scale, fallback) {
    if (typeof document === "undefined") return fallback();
    const n = 18;
    const cv = document.createElement("canvas");
    cv.width = cv.height = n;
    const c = cv.getContext("2d", { willReadFrequently: true });
    if (!c) return fallback();
    c.scale(n / 100, n / 100);
    for (const p of prims) {
      if ((p.o ?? 1) < 0.35) continue;
      canvasPlain(c, { ...p, w: Math.max(p.w ?? 2, 6) }, new Path2D(p.d), pal, n / 100);
    }
    const img = c.getImageData(0, 0, n, n);
    for (let i = 3; i < img.data.length; i += 4) img.data[i] = img.data[i] >= 120 ? 255 : 0;
    c.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(cv, 0, 0, 100, 100);
  },
});
