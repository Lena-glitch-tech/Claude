/**
 * Style-agnostic decor compositions in pixel coordinates: header strips,
 * corner sprays, viewport frame and hero frame. Styles only decide how the
 * resulting primitives look.
 */
import type { HeaderKind } from "@glintfox/core";
import { ringSeg } from "./draw";
import { getMotif } from "./registry";
import { circ, place, poly, rect, rng, star, type Prim } from "./prims";

export type MotifLookup = (id: string) => Prim[];

export type Range = [number, number];

export interface HeaderOpts {
  seed?: number;
  /** Horizontal ranges (px) that must stay clear: nav, cart icon, etc. */
  safe?: Range[];
  twinkle?: boolean;
  /** Motif lookup (the style kit's, so Kawaii and Cartoon can add faces). */
  get?: MotifLookup;
}

const blocked = (a: number, b: number, safe: Range[]) => safe.some(([s, e]) => a < e && b > s);
const r1 = (n: number) => Math.round(n * 10) / 10;

/** Quadratic swag from (x0,y) to (x1,y) that sags `sag` px at its middle. */
function swag(x0: number, x1: number, y: number, sag: number) {
  const cx = (x0 + x1) / 2;
  const cy = y + 2 * sag;
  return {
    d: `M${r1(x0)} ${r1(y)}Q${r1(cx)} ${r1(cy)} ${r1(x1)} ${r1(y)}`,
    at(t: number): [number, number] {
      const u = 1 - t;
      return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y + 2 * u * t * cy + t * t * y];
    },
  };
}

function motifFor(ids: string[], i: number, get: MotifLookup = getMotif): Prim[] {
  return get(ids[i % ids.length]);
}

export function header(kind: HeaderKind, W: number, H: number, motifs: string[], o: HeaderOpts = {}): Prim[] {
  const safe = o.safe ?? [];
  const get = o.get ?? getMotif;
  const rand = rng(o.seed ?? 7);
  const out: Prim[] = [];
  const k = H / 60;

  if (kind === "lights") {
    const n = Math.max(1, Math.round(W / 150));
    const span = W / n;
    out.push({ d: rect(0, 0, W, H * 1.1), tex: "bokeh" });
    for (let i = 0; i < n; i++) {
      const x0 = i * span;
      const x1 = x0 + span;
      if (blocked(x0, x1, safe)) continue;
      const sw = swag(x0, x1, 3, H * 0.22);
      out.push({ d: sw.d, s: "#2f3a2f", w: 1.6 * k, line: true });
      [0.14, 0.38, 0.62, 0.86].forEach((t, j) => {
        const [x, y] = sw.at(t);
        const paint = (i * 4 + j) % 3;
        const tw = o.twinkle ? "gf-tw" : "";
        const delay = `animation-delay:-${(rand() * 2.4).toFixed(2)}s`;
        out.push({ d: rect(x - 2.5 * k, y, 5 * k, 5 * k, 1), f: "#3a3a3a" });
        out.push({ d: `M${r1(x)} ${r1(y + 4 * k)}C${r1(x + 7 * k)} ${r1(y + 10 * k)} ${r1(x + 5 * k)} ${r1(y + 20 * k)} ${r1(x)} ${r1(y + 21 * k)}C${r1(x - 5 * k)} ${r1(y + 20 * k)} ${r1(x - 7 * k)} ${r1(y + 10 * k)} ${r1(x)} ${r1(y + 4 * k)}Z`, f: paint, glow: true, c: tw, st: delay });
      });
    }
  } else if (kind === "garland") {
    const n = Math.max(1, Math.round(W / 190));
    const span = W / n;
    for (let i = 0; i < n; i++) {
      const x0 = i * span;
      const x1 = x0 + span;
      if (blocked(x0, x1, safe)) continue;
      const sw = swag(x0, x1, 6 * k, H * 0.2);
      out.push({ d: sw.d, s: 1, w: 10 * k, line: true, tex: "pine" });
      let dark = "";
      let light = "";
      for (let t = 0; t <= 1.001; t += 0.025) {
        const [x, y] = sw.at(t);
        for (let j = 0; j < 3; j++) {
          const a = rand() * Math.PI * 2;
          const len = (6 + rand() * 7) * k;
          const seg = `M${r1(x)} ${r1(y)}L${r1(x + Math.cos(a) * len)} ${r1(y + Math.sin(a) * len * 0.8)}`;
          if (j === 2) light += seg;
          else dark += seg;
        }
      }
      out.push({ d: dark, s: 1, w: 2 * k, line: true });
      out.push({ d: light, s: "#7fae6a", w: 1.4 * k, line: true, o: 0.7 });
      const size = H * 0.42;
      const [mx, my] = sw.at(0.5);
      out.push(...place(motifFor(motifs, i, get), mx - size / 2, my - size * 0.15, size));
      if (!blocked(x0 - 8, x0 + 8, safe)) out.push(...place(motifFor(motifs, i + 1, get), x0 - size * 0.35, 2, size * 0.7));
    }
  } else if (kind === "bunting") {
    const n = Math.max(1, Math.round(W / 220));
    const span = W / n;
    for (let i = 0; i < n; i++) {
      const x0 = i * span;
      const x1 = x0 + span;
      if (blocked(x0, x1, safe)) continue;
      const sw = swag(x0, x1, 3, H * 0.16);
      out.push({ d: sw.d, s: "#555555", w: 1.4 * k, line: true });
      const flags = Math.max(3, Math.round(span / (34 * k)));
      for (let j = 1; j < flags; j++) {
        const [x, y] = sw.at(j / flags);
        const half = 11 * k;
        out.push({ d: poly([x - half, y, x + half, y, x, y + 30 * k]), f: (i + j) % 3 });
        if (j % 2) out.push({ d: circ(x, y + 9 * k, 2.4 * k), f: "#ffffff", o: 0.55 });
      }
    }
  } else if (kind === "stockings") {
    // A rope swag with stockings pegged along it, alternating designs, ornaments between.
    const n = Math.max(1, Math.round(W / 260));
    const span = W / n;
    const socks = ["stocking", "stockingKnit", "stockingDots"];
    let pegs = 0;
    for (let i = 0; i < n; i++) {
      const x0 = i * span;
      const x1 = x0 + span;
      if (blocked(x0, x1, safe)) continue;
      const sw = swag(x0, x1, 4 * k, H * 0.14);
      out.push({ d: sw.d, s: "#8a6a4a", w: 2.2 * k, line: true });
      out.push({ d: sw.d, s: "#c9a77c", w: 0.8 * k, line: true, o: 0.8 });
      const count = Math.max(2, Math.round(span / (70 * k)));
      for (let j = 0; j < count; j++) {
        const [x, y] = sw.at((j + 0.5) / count);
        const size = H * (1.05 + rand() * 0.2);
        const drop = rand() * 4 * k;
        out.push({ d: `M${r1(x - size * 0.1)} ${r1(y)}L${r1(x - size * 0.1)} ${r1(y + 4 * k + drop)}`, s: "#8a6a4a", w: 1 * k, line: true });
        out.push(...place(get(socks[pegs++ % socks.length]), x - size * 0.5, y - size * 0.06 + drop, size));
        out.push({ d: rect(x - size * 0.1 - 2 * k, y - 2.5 * k, 4 * k, 6 * k, 1), f: "#b08a5a" });
      }
      const [mx, my] = sw.at(0);
      if (i && !blocked(mx - 10, mx + 10, safe)) out.push(...place(motifFor(motifs, i, get), mx - H * 0.2, my - H * 0.05, H * 0.4));
    }
  } else if (kind === "vine") {
    // A leafy vine swag with small blossoms, the occasion's motifs at the low points.
    const n = Math.max(1, Math.round(W / 200));
    const span = W / n;
    for (let i = 0; i < n; i++) {
      const x0 = i * span;
      const x1 = x0 + span;
      if (blocked(x0, x1, safe)) continue;
      const sw = swag(x0, x1, 5 * k, H * 0.18);
      out.push({ d: sw.d, s: "#5d7a3a", w: 2.4 * k, line: true });
      let leaves = "";
      let veins = "";
      let buds = "";
      for (let t = 0.06; t < 0.97; t += 0.075) {
        const [x, y] = sw.at(t);
        const side = Math.round(t / 0.075) % 2 ? 1 : -1;
        const a = (side * (50 + rand() * 25) * Math.PI) / 180 - Math.PI / 2;
        const len = (9 + rand() * 4) * k;
        const tx = x + Math.cos(a + Math.PI / 2) * len;
        const ty = y + Math.sin(a + Math.PI / 2) * len * 0.8;
        const nx = (ty - y) * 0.35;
        const ny = -(tx - x) * 0.35;
        leaves += `M${r1(x)} ${r1(y)}Q${r1((x + tx) / 2 + nx)} ${r1((y + ty) / 2 + ny)} ${r1(tx)} ${r1(ty)}Q${r1((x + tx) / 2 - nx)} ${r1((y + ty) / 2 - ny)} ${r1(x)} ${r1(y)}Z`;
        veins += `M${r1(x)} ${r1(y)}L${r1(tx)} ${r1(ty)}`;
        if (rand() < 0.45) buds += circ(x + side * 3 * k, y + 5 * k, 2.6 * k);
      }
      out.push({ d: leaves, f: "#6f9a4a" });
      out.push({ d: veins, s: "#3f6b2c", w: 0.7 * k, line: true, o: 0.6 });
      out.push({ d: buds, f: 0 });
      const size = H * 0.46;
      const [mx, my] = sw.at(0.5);
      out.push(...place(motifFor(motifs, i, get), mx - size / 2, my - size * 0.25, size));
      if (!blocked(x0 - 8, x0 + 8, safe)) out.push(...place(motifFor(motifs, i + 1, get), x0 - size * 0.32, 0, size * 0.64));
    }
  } else if (kind === "fans") {
    // Pleated half-rosette bunting (red, white and blue by default) joined by striped drapes.
    const n = Math.max(1, Math.round(W / 210));
    const span = W / n;
    const R = H * 0.78;
    const pleats = 9;
    for (let i = 0; i <= n; i++) {
      const cx = i * span;
      if (blocked(cx - R, cx + R, safe)) continue;
      if (i < n && !blocked(cx, cx + span, safe)) {
        const d0 = swag(cx + R * 0.7, cx + span - R * 0.7, 2 * k, H * 0.2);
        const d1 = swag(cx + R * 0.7, cx + span - R * 0.7, 6 * k, H * 0.2);
        const d2 = swag(cx + R * 0.7, cx + span - R * 0.7, 10 * k, H * 0.2);
        out.push({ d: d0.d, s: 0, w: 4.5 * k, line: true }, { d: d1.d, s: "#ffffff", w: 4.5 * k, line: true }, { d: d1.d, s: "#9aa5b1", w: 0.6 * k, line: true, o: 0.6 }, { d: d2.d, s: 1, w: 4.5 * k, line: true });
      }
      let red = "";
      let white = "";
      let blue = "";
      let shade = "";
      for (let j = 0; j < pleats; j++) {
        const a0 = (j * Math.PI) / pleats;
        const a1 = ((j + 1) * Math.PI) / pleats;
        red += ringSeg(cx, 0, R * 0.7, R, a0, a1, 2);
        white += ringSeg(cx, 0, R * 0.44, R * 0.7, a0, a1, 2);
        blue += ringSeg(cx, 0, R * 0.18, R * 0.44, a0, a1, 2);
        if (j % 2) shade += ringSeg(cx, 0, R * 0.18, R, a0, a1, 2);
      }
      out.push({ d: red, f: 0 }, { d: white, f: "#ffffff" }, { d: blue, f: 1 }, { d: shade, f: "#000000", o: 0.1 });
      out.push({ d: `M${r1(cx - R)} 0A${r1(R)} ${r1(R)} 0 0 0 ${r1(cx + R)} 0M${r1(cx - R * 0.7)} 0A${r1(R * 0.7)} ${r1(R * 0.7)} 0 0 0 ${r1(cx + R * 0.7)} 0`, s: "#000000", w: 0.6 * k, line: true, o: 0.2 });
      out.push({ d: `M${r1(cx - R * 0.2)} 0A${r1(R * 0.2)} ${r1(R * 0.2)} 0 0 0 ${r1(cx + R * 0.2)} 0Z`, f: 1 });
      out.push({ d: star(cx, R * 0.08, R * 0.1, R * 0.04, 5), f: "#ffffff" });
      if (i && i % 2 === 0) out.push(...place(motifFor(motifs, i, get), cx + span / 2 - H * 0.22, H * 0.3, H * 0.44));
    }
  } else {
    // icicles
    const seg = 60;
    for (let x0 = 0; x0 < W; x0 += seg) {
      const x1 = Math.min(W, x0 + seg);
      if (blocked(x0, x1, safe)) continue;
      out.push({ d: `M${x0} 0H${x1}V${r1(7 * k)}Q${r1((x0 + x1) / 2)} ${r1(12 * k)} ${x0} ${r1(7 * k)}Z`, f: "#f4f8fc", s: "#a9c4da", w: 0.8 });
      for (let x = x0 + 6 + rand() * 6; x < x1 - 6; x += 14 + rand() * 10) {
        const len = (14 + rand() * 40) * k;
        const half = (3 + rand() * 3) * k;
        out.push({ d: `M${r1(x - half)} ${r1(6 * k)}L${r1(x)} ${r1(6 * k + len)}L${r1(x + half)} ${r1(6 * k)}Z`, f: "#d6e9f6", s: "#8fb3cf", w: 0.8, o: 0.95 });
        out.push({ d: `M${r1(x + half * 0.2)} ${r1(6 * k)}L${r1(x)} ${r1(6 * k + len)}L${r1(x + half)} ${r1(6 * k)}Z`, f: "#9fc3dd", o: 0.45 });
        out.push({ d: `M${r1(x - half * 0.3)} ${r1(8 * k)}L${r1(x - half * 0.1)} ${r1(6 * k + len * 0.6)}`, s: "#ffffff", w: 1, line: true, o: 0.8 });
      }
    }
  }
  return out;
}

/** Top-left corner spray; other corners are mirrored with CSS transforms. */
export function corner(size: number, motifs: string[], get: MotifLookup = getMotif): Prim[] {
  const out: Prim[] = [
    { d: `M0 ${r1(size * 0.8)}Q${r1(size * 0.18)} ${r1(size * 0.18)} ${r1(size * 0.8)} 0`, s: 1, w: Math.max(1.5, size * 0.025), line: true },
    { d: `M${r1(size * 0.05)} ${r1(size * 0.55)}Q${r1(size * 0.3)} ${r1(size * 0.3)} ${r1(size * 0.55)} ${r1(size * 0.05)}`, s: 2, w: Math.max(1, size * 0.012), line: true, o: 0.8 },
  ];
  out.push(...place(motifFor(motifs, 0, get), size * 0.02, size * 0.02, size * 0.42));
  out.push(...place(motifFor(motifs, 1, get), size * 0.46, size * 0.0, size * 0.24));
  out.push(...place(motifFor(motifs, 2, get), size * 0.0, size * 0.46, size * 0.24));
  out.push({ d: circ(size * 0.7, size * 0.22, size * 0.025) + circ(size * 0.22, size * 0.7, size * 0.025) + circ(size * 0.5, size * 0.36, size * 0.02), f: 2 });
  return out;
}

/** Thin double-line frame around a W×H box with small corner motifs. */
export function frame(W: number, H: number, motifs: string[], get: MotifLookup = getMotif): Prim[] {
  const out: Prim[] = [
    { d: rect(6, 6, W - 12, H - 12, 4), s: 2, w: 1.5, line: true, o: 0.85 },
    { d: rect(11, 11, W - 22, H - 22, 2), s: 0, w: 0.75, line: true, o: 0.6 },
  ];
  const m = motifFor(motifs, 0, get);
  const s = 22;
  for (const [x, y] of [[0, 0], [W - s, 0], [0, H - s], [W - s, H - s]]) out.push(...place(m, x, y, s));
  return out;
}

/** Festive frame around a hero image: border, a swag across the top and motifs in the top corners. */
export function heroFrame(W: number, H: number, motifs: string[], get: MotifLookup = getMotif): Prim[] {
  const s = Math.max(40, Math.min(W, H) * 0.2);
  const out: Prim[] = [{ d: rect(8, 8, W - 16, H - 16, 6), s: 2, w: 3, line: true, o: 0.9 }];
  const sw = swag(s * 0.6, W - s * 0.6, 10, Math.min(28, H * 0.05));
  out.push({ d: sw.d, s: 1, w: 5, line: true, tex: "pine" });
  out.push({ d: sw.d, s: 2, w: 1.5, line: true, o: 0.9 });
  out.push(...place(motifFor(motifs, 0, get), -s * 0.1, -s * 0.1, s));
  out.push(...place(motifFor(motifs, 0, get), W - s * 0.9, -s * 0.1, s));
  out.push(...place(motifFor(motifs, 1, get), W / 2 - s * 0.25, 8, s * 0.5));
  return out;
}
