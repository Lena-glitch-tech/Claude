/**
 * Drawing primitives shared by every style. Motifs and decor pieces are
 * described once as lists of primitives; each style renders them with its
 * own treatment (fills, metallic strokes, sketchy lines, gradients…).
 */

/** Palette index (wraps around) or a literal CSS color. */
export type Paint = number | string;

export interface Prim {
  /** SVG path data. */
  d: string;
  /** Fill paint. Omit for stroke-only. */
  f?: Paint;
  /** Stroke paint. */
  s?: Paint;
  /** Stroke width in the drawing's units. */
  w?: number;
  /** Opacity 0–1. */
  o?: number;
  /** Pure line work (styles never fill it). */
  line?: boolean;
  /** Light source (string lights): styles may add a glow. */
  glow?: boolean;
  /** Optional class / inline style (twinkle animation and delay). */
  c?: string;
  st?: string;
  /** Texture hint for the Classic style, e.g. "pine". */
  tex?: string;
  /** Scale the motif was placed at; styles multiply their fixed outline widths by it. */
  k?: number;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

export const circ = (cx: number, cy: number, r: number) =>
  `M${r2(cx - r)} ${r2(cy)}a${r2(r)} ${r2(r)} 0 1 0 ${r2(2 * r)} 0a${r2(r)} ${r2(r)} 0 1 0 ${r2(-2 * r)} 0Z`;

export const ell = (cx: number, cy: number, rx: number, ry: number) =>
  `M${r2(cx - rx)} ${r2(cy)}a${r2(rx)} ${r2(ry)} 0 1 0 ${r2(2 * rx)} 0a${r2(rx)} ${r2(ry)} 0 1 0 ${r2(-2 * rx)} 0Z`;

export const rect = (x: number, y: number, w: number, h: number, r = 0) =>
  r
    ? `M${r2(x + r)} ${r2(y)}h${r2(w - 2 * r)}a${r2(r)} ${r2(r)} 0 0 1 ${r2(r)} ${r2(r)}v${r2(h - 2 * r)}a${r2(r)} ${r2(r)} 0 0 1 ${r2(-r)} ${r2(r)}h${r2(-(w - 2 * r))}a${r2(r)} ${r2(r)} 0 0 1 ${r2(-r)} ${r2(-r)}v${r2(-(h - 2 * r))}a${r2(r)} ${r2(r)} 0 0 1 ${r2(r)} ${r2(-r)}Z`
    : `M${r2(x)} ${r2(y)}h${r2(w)}v${r2(h)}h${r2(-w)}Z`;

export const poly = (pts: number[]) => {
  let d = "";
  for (let i = 0; i < pts.length; i += 2) d += (i ? "L" : "M") + r2(pts[i]) + " " + r2(pts[i + 1]);
  return d + "Z";
};

export const line = (pts: number[]) => {
  let d = "";
  for (let i = 0; i < pts.length; i += 2) d += (i ? "L" : "M") + r2(pts[i]) + " " + r2(pts[i + 1]);
  return d;
};

/** Regular star / burst with n points. */
export function star(cx: number, cy: number, R: number, r: number, n: number, rotDeg = -90): string {
  const pts: number[] = [];
  for (let i = 0; i < n * 2; i++) {
    const a = ((rotDeg + (i * 180) / n) * Math.PI) / 180;
    const rad = i % 2 ? r : R;
    pts.push(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
  }
  return poly(pts);
}

/** Rotates every point of a path made only of absolute M/L/C/Q/Z commands. */
export function rotatePath(d: string, deg: number, cx = 50, cy = 50): string {
  const a = (deg * Math.PI) / 180;
  const cos = Math.cos(a);
  const sin = Math.sin(a);
  let isX = true;
  let px = 0;
  return d.replace(/-?\d*\.?\d+(?:e-?\d+)?/g, (m) => {
    const v = Number(m);
    if (isX) {
      px = v;
      isX = false;
      return "\u0000"; // placeholder, replaced once y is known
    }
    isX = true;
    const x = cx + (px - cx) * cos - (v - cy) * sin;
    const y = cy + (px - cx) * sin + (v - cy) * cos;
    return `${r2(x)} ${r2(y)}`;
  }).replace(/\u0000\s*/g, "");
}

/** Deterministic PRNG so decor looks the same on every page view. */
export function rng(seed: number): () => number {
  let s = seed >>> 0 || 1;
  return () => {
    s ^= s << 13;
    s ^= s >>> 17;
    s ^= s << 5;
    return (s >>> 0) / 4294967296;
  };
}

/** Moves/scales a motif from its 100×100 box into place. */
export function place(prims: Prim[], x: number, y: number, size: number, rot = 0): Prim[] {
  const k = size / 100;
  return prims.map((p) => ({
    ...p,
    d: (rot ? rotatePath(p.d, rot) : p.d).replace(/([MLCQAHVZmlcqahvz])([^MLCQAHVZmlcqahvz]*)/g, (_, cmd: string, args: string) =>
      cmd + transformArgs(cmd, args, x, y, k),
    ),
    w: p.w !== undefined ? p.w * k : undefined,
    k: (p.k ?? 1) * k,
  }));
}

function transformArgs(cmd: string, args: string, x: number, y: number, k: number): string {
  const nums = args.match(/-?\d*\.?\d+(?:e-?\d+)?/g)?.map(Number) ?? [];
  if (!nums.length) return "";
  const rel = cmd === cmd.toLowerCase();
  const C = cmd.toUpperCase();
  const out: number[] = [];
  if (C === "A") {
    for (let i = 0; i + 6 < nums.length; i += 7) {
      out.push(nums[i] * k, nums[i + 1] * k, nums[i + 2], nums[i + 3], nums[i + 4]);
      out.push(rel ? nums[i + 5] * k : x + nums[i + 5] * k, rel ? nums[i + 6] * k : y + nums[i + 6] * k);
    }
  } else if (C === "H") {
    for (const n of nums) out.push(rel ? n * k : x + n * k);
  } else if (C === "V") {
    for (const n of nums) out.push(rel ? n * k : y + n * k);
  } else {
    for (let i = 0; i < nums.length; i++) out.push(rel ? nums[i] * k : (i % 2 ? y : x) + nums[i] * k);
  }
  return out.map(r2).join(" ");
}
