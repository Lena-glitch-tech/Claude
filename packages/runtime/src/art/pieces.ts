/**
 * Style-agnostic decor compositions in pixel coordinates: header strips,
 * corner sprays, viewport frame and hero frame. Styles only decide how the
 * resulting primitives look.
 */
import type { HeaderKind } from "@festoon/core";
import { MOTIFS } from "./motifs";
import { circ, place, poly, rect, rng, type Prim } from "./prims";

export type Range = [number, number];

export interface HeaderOpts {
  seed?: number;
  /** Horizontal ranges (px) that must stay clear: nav, cart icon, etc. */
  safe?: Range[];
  twinkle?: boolean;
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

function motifFor(ids: string[], i: number): Prim[] {
  return MOTIFS[ids[i % ids.length]] ?? MOTIFS.star;
}

export function header(kind: HeaderKind, W: number, H: number, motifs: string[], o: HeaderOpts = {}): Prim[] {
  const safe = o.safe ?? [];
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
        const tw = o.twinkle ? "fe-tw" : "";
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
      out.push(...place(motifFor(motifs, i), mx - size / 2, my - size * 0.15, size));
      if (!blocked(x0 - 8, x0 + 8, safe)) out.push(...place(motifFor(motifs, i + 1), x0 - size * 0.35, 2, size * 0.7));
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
        out.push(...place(MOTIFS[socks[pegs++ % socks.length]], x - size * 0.5, y - size * 0.06 + drop, size));
        out.push({ d: rect(x - size * 0.1 - 2 * k, y - 2.5 * k, 4 * k, 6 * k, 1), f: "#b08a5a" });
      }
      const [mx, my] = sw.at(0);
      if (i && !blocked(mx - 10, mx + 10, safe)) out.push(...place(motifFor(motifs, i), mx - H * 0.2, my - H * 0.05, H * 0.4));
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
export function corner(size: number, motifs: string[]): Prim[] {
  const out: Prim[] = [
    { d: `M0 ${r1(size * 0.8)}Q${r1(size * 0.18)} ${r1(size * 0.18)} ${r1(size * 0.8)} 0`, s: 1, w: Math.max(1.5, size * 0.025), line: true },
    { d: `M${r1(size * 0.05)} ${r1(size * 0.55)}Q${r1(size * 0.3)} ${r1(size * 0.3)} ${r1(size * 0.55)} ${r1(size * 0.05)}`, s: 2, w: Math.max(1, size * 0.012), line: true, o: 0.8 },
  ];
  out.push(...place(motifFor(motifs, 0), size * 0.02, size * 0.02, size * 0.42));
  out.push(...place(motifFor(motifs, 1), size * 0.46, size * 0.0, size * 0.24));
  out.push(...place(motifFor(motifs, 2), size * 0.0, size * 0.46, size * 0.24));
  out.push({ d: circ(size * 0.7, size * 0.22, size * 0.025) + circ(size * 0.22, size * 0.7, size * 0.025) + circ(size * 0.5, size * 0.36, size * 0.02), f: 2 });
  return out;
}

/** Thin double-line frame around a W×H box with small corner motifs. */
export function frame(W: number, H: number, motifs: string[]): Prim[] {
  const out: Prim[] = [
    { d: rect(6, 6, W - 12, H - 12, 4), s: 2, w: 1.5, line: true, o: 0.85 },
    { d: rect(11, 11, W - 22, H - 22, 2), s: 0, w: 0.75, line: true, o: 0.6 },
  ];
  const m = motifFor(motifs, 0);
  const s = 22;
  for (const [x, y] of [[0, 0], [W - s, 0], [0, H - s], [W - s, H - s]]) out.push(...place(m, x, y, s));
  return out;
}

/** Festive frame around a hero image: border, a swag across the top and motifs in the top corners. */
export function heroFrame(W: number, H: number, motifs: string[]): Prim[] {
  const s = Math.max(40, Math.min(W, H) * 0.2);
  const out: Prim[] = [{ d: rect(8, 8, W - 16, H - 16, 6), s: 2, w: 3, line: true, o: 0.9 }];
  const sw = swag(s * 0.6, W - s * 0.6, 10, Math.min(28, H * 0.05));
  out.push({ d: sw.d, s: 1, w: 5, line: true, tex: "pine" });
  out.push({ d: sw.d, s: 2, w: 1.5, line: true, o: 0.9 });
  out.push(...place(motifFor(motifs, 0), -s * 0.1, -s * 0.1, s));
  out.push(...place(motifFor(motifs, 0), W - s * 0.9, -s * 0.1, s));
  out.push(...place(motifFor(motifs, 1), W / 2 - s * 0.25, 8, s * 0.5));
  return out;
}
