/** Geometry helpers for drawing motifs in a 100×100 box. */
import { circ, rotatePath } from "./prims";

export const n1 = (v: number) => Math.round(v * 10) / 10;
export const pt = (x: number, y: number) => `${n1(x)} ${n1(y)}`;
export const TAU = Math.PI * 2;

/** `n` small circles evenly spaced on a ring. */
export function dots(cx: number, cy: number, r: number, n: number, size: number, start = -Math.PI / 2): string {
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = start + (i * TAU) / n;
    d += circ(cx + Math.cos(a) * r, cy + Math.sin(a) * r, size);
  }
  return d;
}

/** `n` copies of an absolute-coordinate path, rotated around (cx, cy). */
export function spin(d: string, n: number, cx = 50, cy = 50, offset = 0): string {
  let out = "";
  for (let i = 0; i < n; i++) out += rotatePath(d, offset + (360 / n) * i, cx, cy);
  return out;
}

/** A pointed petal from (cx, cy) pointing up. */
export function petal(cx: number, cy: number, len: number, wid: number): string {
  const tip = cy - len;
  return `M${pt(cx, cy)}C${pt(cx - wid, cy - len * 0.35)} ${pt(cx - wid * 0.55, tip + len * 0.08)} ${pt(cx, tip)}C${pt(cx + wid * 0.55, tip + len * 0.08)} ${pt(cx + wid, cy - len * 0.35)} ${pt(cx, cy)}Z`;
}

/** A rounded petal (daisy, sunflower) from (cx, cy) pointing up. */
export function roundPetal(cx: number, cy: number, len: number, wid: number): string {
  const tip = cy - len;
  return `M${pt(cx, cy)}C${pt(cx - wid, cy - len * 0.3)} ${pt(cx - wid, tip)} ${pt(cx, tip)}C${pt(cx + wid, tip)} ${pt(cx + wid, cy - len * 0.3)} ${pt(cx, cy)}Z`;
}

/** Ellipse from cubic curves (unlike `ell`, safe to rotate with rotatePath). */
export function ellC(cx: number, cy: number, rx: number, ry: number): string {
  const k = 0.5523;
  return (
    `M${pt(cx - rx, cy)}C${pt(cx - rx, cy - ry * k)} ${pt(cx - rx * k, cy - ry)} ${pt(cx, cy - ry)}` +
    `C${pt(cx + rx * k, cy - ry)} ${pt(cx + rx, cy - ry * k)} ${pt(cx + rx, cy)}` +
    `C${pt(cx + rx, cy + ry * k)} ${pt(cx + rx * k, cy + ry)} ${pt(cx, cy + ry)}` +
    `C${pt(cx - rx * k, cy + ry)} ${pt(cx - rx, cy + ry * k)} ${pt(cx - rx, cy)}Z`
  );
}

/** Point on a quadratic Bézier. */
export function qpt(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, t: number): [number, number] {
  const u = 1 - t;
  return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1];
}

/** Dots spread along a quadratic curve. */
export function dotsOnCurve(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, n: number, size: number): string {
  let d = "";
  for (let i = 1; i <= n; i++) {
    const [x, y] = qpt(x0, y0, cx, cy, x1, y1, i / (n + 1));
    d += circ(x, y, size);
  }
  return d;
}

/** Maps every coordinate pair of an absolute M/L/C/Q/Z path. */
export function xf(d: string, f: (x: number, y: number) => [number, number]): string {
  let px = 0;
  let isX = true;
  return d
    .replace(/-?\d*\.?\d+(?:e-?\d+)?/g, (m) => {
      const v = Number(m);
      if (isX) {
        px = v;
        isX = false;
        return "\u0000";
      }
      isX = true;
      const [x, y] = f(px, v);
      return pt(x, y);
    })
    .replace(/\u0000\s*/g, "");
}

/** A band of a ring between radii r0 and r1, angles a0→a1 (radians), as a polygon. */
export function ringSeg(cx: number, cy: number, r0: number, r1: number, a0: number, a1: number, steps = 4): string {
  let d = "";
  for (let i = 0; i <= steps; i++) {
    const a = a0 + ((a1 - a0) * i) / steps;
    d += (i ? "L" : "M") + pt(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
  }
  for (let i = steps; i >= 0; i--) {
    const a = a0 + ((a1 - a0) * i) / steps;
    d += "L" + pt(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
  }
  return d + "Z";
}

/** Polygon through sampled points of f(t), t in 0..1. */
export function sampled(n: number, f: (t: number) => [number, number]): string {
  let d = "";
  for (let i = 0; i <= n; i++) d += (i ? "L" : "M") + pt(...f(i / n));
  return d;
}

/** Rectangle as an absolute polygon (safe to rotate with rotatePath, unlike `rect`). */
export const box = (x: number, y: number, w: number, h: number) => `M${pt(x, y)}L${pt(x + w, y)}L${pt(x + w, y + h)}L${pt(x, y + h)}Z`;
