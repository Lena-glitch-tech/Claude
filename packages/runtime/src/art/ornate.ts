/**
 * Detailed ornaments. Like the rest of the motif library, every shape here is
 * original and generated from code in a 100×100 box, so the style chunks stay
 * small while the drawings carry filigree, veins, ribs and other fine detail.
 * Paint numbers are palette indices (0 primary, 1 secondary, 2 accent, 3 light).
 */
import { circ, ell, poly, rect, rotatePath, star, type Prim } from "./prims";

const W = "#ffffff";
const INK = "#2b2b2b";
const BARK = "#6b4426";
const SCALE = "#8a5a35";
const SCALE_EDGE = "#4f3119";
const SCALE_TIP = "#c79563";
const VINE = "#5f6b2e";

const n1 = (v: number) => Math.round(v * 10) / 10;
const pt = (x: number, y: number) => `${n1(x)} ${n1(y)}`;
const TAU = Math.PI * 2;

/** `n` small circles evenly spaced on a ring. */
function dots(cx: number, cy: number, r: number, n: number, size: number, start = -Math.PI / 2): string {
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = start + (i * TAU) / n;
    d += circ(cx + Math.cos(a) * r, cy + Math.sin(a) * r, size);
  }
  return d;
}

/** `n` copies of an absolute-coordinate path, rotated around (cx, cy). */
function spin(d: string, n: number, cx = 50, cy = 50, offset = 0): string {
  let out = "";
  for (let i = 0; i < n; i++) out += rotatePath(d, offset + (360 / n) * i, cx, cy);
  return out;
}

/** A pointed petal / bract from (cx, cy) pointing up. */
function petal(cx: number, cy: number, len: number, wid: number, notch = 0): string {
  const tip = cy - len;
  if (!notch) return `M${pt(cx, cy)}C${pt(cx - wid, cy - len * 0.35)} ${pt(cx - wid * 0.55, tip + len * 0.08)} ${pt(cx, tip)}C${pt(cx + wid * 0.55, tip + len * 0.08)} ${pt(cx + wid, cy - len * 0.35)} ${pt(cx, cy)}Z`;
  return (
    `M${pt(cx, cy)}C${pt(cx - wid, cy - len * 0.35)} ${pt(cx - wid * 0.9, tip + len * 0.1)} ${pt(cx - wid * 0.45, tip)}` +
    `L${pt(cx, tip + notch)}L${pt(cx + wid * 0.45, tip)}C${pt(cx + wid * 0.9, tip + len * 0.1)} ${pt(cx + wid, cy - len * 0.35)} ${pt(cx, cy)}Z`
  );
}

/** Point on a quadratic Bézier. */
function qpt(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, t: number): [number, number] {
  const u = 1 - t;
  return [u * u * x0 + 2 * u * t * cx + t * t * x1, u * u * y0 + 2 * u * t * cy + t * t * y1];
}

/** Dots spread along a quadratic curve. */
function dotsOnCurve(x0: number, y0: number, cx: number, cy: number, x1: number, y1: number, n: number, size: number): string {
  let d = "";
  for (let i = 1; i <= n; i++) {
    const [x, y] = qpt(x0, y0, cx, cy, x1, y1, i / (n + 1));
    d += circ(x, y, size);
  }
  return d;
}

/** Maps local leaf coordinates (base at origin, pointing along +x) into place. */
function frame(bx: number, by: number, deg: number) {
  const a = (deg * Math.PI) / 180;
  const c = Math.cos(a);
  const s = Math.sin(a);
  return (x: number, y: number) => pt(bx + x * c - y * s, by + x * s + y * c);
}

/** Holly leaf with scalloped spines, plus its midrib and side veins. */
function hollyLeaf(bx: number, by: number, deg: number, L: number, wd: number): { leaf: string; veins: string } {
  const P = frame(bx, by, deg);
  const n = 4;
  const env = (t: number) => Math.sin(Math.PI * Math.min(1, 0.12 + t * 0.92));
  const valley = (k: number, sg: number) => P(((k + 0.15) / n) * L, sg * wd * 0.45 * env((k + 0.15) / n));
  const spike = (k: number, sg: number) => P(((k + 0.6) / n) * L, sg * wd * 1.08 * env((k + 0.6) / n));
  let leaf = `M${P(0, 0)}`;
  for (let k = 0; k < n; k++) leaf += `Q${valley(k, -1)} ${spike(k, -1)}`;
  leaf += `Q${P(L * 0.95, -wd * 0.2)} ${P(L, 0)}Q${P(L * 0.95, wd * 0.2)} ${spike(n - 1, 1)}`;
  for (let k = n - 1; k > 0; k--) leaf += `Q${valley(k, 1)} ${spike(k - 1, 1)}`;
  leaf += `Q${valley(0, 1)} ${P(0, 0)}Z`;
  let veins = `M${P(0, 0)}L${P(L * 0.92, 0)}`;
  for (let k = 0; k < n; k++) {
    const t = (k + 0.6) / n;
    veins += `M${P(t * L - 7, 0)}L${P(t * L, -wd * env(t) * 0.8)}M${P(t * L - 7, 0)}L${P(t * L, wd * env(t) * 0.8)}`;
  }
  return { leaf, veins };
}

function holly(): Prim[] {
  const a = hollyLeaf(50, 56, 200, 46, 15);
  const b = hollyLeaf(50, 56, 340, 46, 15);
  const c = hollyLeaf(50, 54, 268, 34, 11);
  return [
    { d: c.leaf, f: 1, o: 0.85 },
    { d: a.leaf + b.leaf, f: 1 },
    { d: a.veins + b.veins + c.veins, s: 3, w: 1.2, line: true, o: 0.55 },
    { d: circ(43, 62, 8.5) + circ(58, 63, 8.5) + circ(50, 74, 8.5), f: 0 },
    { d: circ(40, 59, 2.4) + circ(55, 60, 2.4) + circ(47, 71, 2.4), f: W, o: 0.7 },
    { d: circ(46, 66, 1.1) + circ(61, 67, 1.1) + circ(53, 78, 1.1), f: INK, o: 0.45 },
  ];
}

function bauble(): Prim[] {
  const cy = 60;
  const R = 33;
  const half = (y: number) => Math.sqrt(R * R - (y - cy) * (y - cy));
  const band = (y: number, bow: number) => `M${pt(50 - half(y), y)}Q${pt(50, y + bow)} ${pt(50 + half(y), y)}`;
  const dotRow = (y: number, bow: number, n: number) => dotsOnCurve(50 - half(y), y, 50, y + bow, 50 + half(y), y, n, 1.3);
  return [
    { d: "M50 15C42 3 58 0 50 13", s: 2, w: 2.4, line: true },
    { d: circ(50, cy, R), f: 0 },
    { d: band(44, 7) + band(76, 7), s: 2, w: 3, line: true },
    { d: band(48, 7) + band(72, 7), s: 2, w: 1, line: true, o: 0.8 },
    { d: dotRow(41, 7, 9) + dotRow(79, 6, 7), f: 2 },
    { d: spin(petal(50, 60, 12, 5), 8, 50, 60), f: 2 },
    { d: spin(petal(50, 60, 7, 3), 8, 50, 60, 22.5), f: 3, o: 0.8 },
    { d: circ(50, 60, 2.6), f: 0 },
    { d: poly([28, 60, 31, 56, 34, 60, 31, 64]) + poly([66, 60, 69, 56, 72, 60, 69, 64]) + circ(24, 60, 1.2) + circ(76, 60, 1.2), f: 2 },
    { d: poly([41, 14, 59, 14, 57, 27, 43, 27]), f: 2 },
    { d: "M44 15L45 26M48 15L48.5 26M52 15L51.5 26M56 15L55 26", s: INK, w: 0.8, line: true, o: 0.3 },
    { d: "M45 92Q50 101 55 92Z", f: 2 },
    { d: "M27 54C27 40 37 32 46 31C38 37 33 45 32 56Z", f: W, o: 0.4 },
    { d: circ(40, 39, 2), f: W, o: 0.6 },
  ];
}

function starOrnate(): Prim[] {
  let rays = "";
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) * TAU) / 16 - Math.PI / 2;
    rays += `M${pt(50 + Math.cos(a) * 22, 50 + Math.sin(a) * 22)}L${pt(50 + Math.cos(a) * (i % 2 ? 40 : 47), 50 + Math.sin(a) * (i % 2 ? 40 : 47))}`;
  }
  return [
    { d: rays, s: 2, w: 1.1, line: true, o: 0.75 },
    { d: star(50, 50, 46, 19, 8), f: 2 },
    { d: star(50, 50, 30, 13, 8, -67.5), f: 3, o: 0.55 },
    { d: dots(50, 50, 22, 8, 1.4, -Math.PI / 2 + Math.PI / 8), f: 2 },
    { d: star(50, 50, 15, 4, 4), f: W, o: 0.85 },
  ];
}

function snowflakeOrnate(): Prim[] {
  let arm = "M50 40L50 7";
  let fine = "";
  for (const [y, len] of [
    [33, 15],
    [22, 11],
    [13, 6],
  ] as const) {
    const dx = len * 0.866;
    const dy = len * 0.5;
    arm += `M50 ${y}L${pt(50 - dx, y - dy)}M50 ${y}L${pt(50 + dx, y - dy)}`;
    if (len > 8) {
      const mx = dx * 0.55;
      const my = y - dy * 0.55;
      fine += `M${pt(50 - mx, my)}L${pt(50 - mx, my - 5)}M${pt(50 + mx, my)}L${pt(50 + mx, my - 5)}`;
      fine += `M${pt(50 - mx, my)}L${pt(50 - mx - 4.3, my + 2.5)}M${pt(50 + mx, my)}L${pt(50 + mx + 4.3, my + 2.5)}`;
    }
  }
  const tip = poly([50, 2, 53, 7, 50, 11, 47, 7]);
  const hex = poly([50, 41, 57.8, 45.5, 57.8, 54.5, 50, 59, 42.2, 54.5, 42.2, 45.5]);
  return [
    { d: spin(arm, 6), s: 0, w: 3.4, line: true },
    { d: spin(fine, 6), s: 0, w: 1.6, line: true },
    { d: spin(tip, 6), f: 0 },
    { d: hex, s: 0, w: 2.2, line: true },
    { d: spin("M50 44L50 47", 6), s: 0, w: 1.4, line: true },
    { d: circ(50, 50, 3), f: 0 },
  ];
}

function pine(): Prim[] {
  const tiers: [number, number, number][] = [
    [46, 84, 38],
    [34, 68, 30],
    [22, 52, 22],
    [11, 36, 14],
  ];
  let body = "";
  let shade = "";
  let swags = "";
  let baubles0 = "";
  let baubles2 = "";
  tiers.forEach(([top, bot, hw], i) => {
    const n = 4 + (3 - i);
    let d = `M50 ${top}L${pt(50 + hw, bot)}`;
    let s = `M50 ${top}L${pt(50 + hw, bot)}`;
    for (let j = 0; j < n; j++) {
      const x0 = 50 + hw - (2 * hw * j) / n;
      const x1 = 50 + hw - (2 * hw * (j + 1)) / n;
      d += `Q${pt((x0 + x1) / 2, bot + 5)} ${pt(x1, bot)}`;
      if (x1 >= 50) s += `Q${pt((x0 + x1) / 2, bot + 5)} ${pt(x1, bot)}`;
    }
    body += d + "Z";
    shade += s + "L50 " + bot + "Z";
    if (i < 3) {
      const y = top + (bot - top) * 0.62;
      const w = hw * 0.78;
      swags += `M${pt(50 - w, y - 4)}Q50 ${n1(y + 6)} ${pt(50 + w, y - 8)}`;
      const [bx, by] = qpt(50 - w, y - 4, 50, y + 6, 50 + w, y - 8, 0.25);
      const [cx2, cy2] = qpt(50 - w, y - 4, 50, y + 6, 50 + w, y - 8, 0.72);
      baubles0 += circ(bx, by + 3.5, 2.8);
      baubles2 += circ(cx2, cy2 + 3.5, 2.4);
      baubles2 += circ(50 + (i % 2 ? -1 : 1) * hw * 0.55, bot - 3, 2.2);
    }
  });
  return [
    { d: rect(44, 82, 12, 14, 1.5), f: BARK },
    { d: body, f: 1 },
    { d: shade, f: INK, o: 0.14 },
    { d: swags, s: 2, w: 1.8, line: true },
    { d: baubles0, f: 0 },
    { d: baubles2, f: 2 },
    { d: "M50 1L50 5M43 4L45.5 6.5M57 4L54.5 6.5", s: 2, w: 1.2, line: true },
    { d: star(50, 11, 8, 3.4, 5), f: 2 },
  ];
}

function poinsettia(): Prim[] {
  let ribs = "";
  for (let i = 0; i < 6; i++) ribs += rotatePath("M50 50L50 12M50 26L45 21M50 26L55 21M50 36L44 31M50 36L56 31", i * 60);
  return [
    { d: spin(petal(50, 50, 48, 12), 3, 50, 50, 30), f: 1 },
    { d: spin("M50 50L50 8", 3, 50, 50, 30), s: 3, w: 1, line: true, o: 0.5 },
    { d: spin(petal(50, 50, 44, 15), 6), f: 0 },
    { d: ribs, s: INK, w: 0.9, line: true, o: 0.25 },
    { d: spin(petal(50, 50, 27, 11), 6, 50, 50, 30), f: 0 },
    { d: spin(petal(50, 50, 27, 11), 6, 50, 50, 30), s: INK, w: 0.8, line: true, o: 0.2 },
    { d: spin("M50 50L50 30", 6, 50, 50, 30), s: INK, w: 0.8, line: true, o: 0.22 },
    { d: dots(50, 50, 5.5, 6, 2.6) + circ(50, 50, 2.6), f: 2 },
    { d: dots(50, 50, 5.5, 6, 1) + circ(50, 50, 1), f: 1 },
  ];
}

function bell(): Prim[] {
  return [
    { d: "M50 20C35 20 31 33 31 46C31 60 28 68 19 76L81 76C72 68 69 60 69 46C69 33 65 20 50 20Z", f: 2 },
    { d: "M50 20C44 20 40 25 38 32C42 26 46 24 50 24Z", f: W, o: 0.35 },
    { d: "M36 36C35 48 35 60 29 70C33 66 37 58 38 48Z", f: W, o: 0.3 },
    { d: "M29 58Q50 63 71 58M28.5 64Q50 69 71.5 64", s: INK, w: 1, line: true, o: 0.3 },
    { d: dotsOnCurve(29, 61, 50, 66, 71, 61, 9, 1.1), f: INK, o: 0.3 },
    { d: ell(50, 77, 32, 4.5), f: 2 },
    { d: ell(50, 77, 32, 4.5), s: INK, w: 1, line: true, o: 0.25 },
    { d: circ(50, 85, 6), f: 2 },
    { d: circ(48, 83, 1.8), f: W, o: 0.5 },
    { d: "M50 18C42 8 28 8 30 16C32 22 44 21 50 18ZM50 18C58 8 72 8 70 16C68 22 56 21 50 18Z", f: 0 },
    { d: "M48 20L40 34L45 32L47 37L50 21ZM52 20L60 34L55 32L53 37L50 21Z", f: 0, o: 0.92 },
    { d: "M50 18C44 12 36 11 34 14M50 18C56 12 64 11 66 14", s: INK, w: 0.9, line: true, o: 0.25 },
    { d: circ(50, 18, 3.6), f: 0 },
  ];
}

function candyCane(): Prim[] {
  // Centerline: straight shaft up from (60, 94) to (60, 36), then a hook to (28, 36).
  const S = 58;
  const R = 16;
  const total = S + Math.PI * R;
  const at = (u: number): [number, number, number] => {
    const s = u * total;
    if (s <= S) return [60, 94 - s, -Math.PI / 2];
    const th = -(s - S) / R;
    return [44 + Math.cos(th) * R, 36 + Math.sin(th) * R, th - Math.PI / 2];
  };
  const off = (u: number, k: number) => {
    const [x, y, a] = at(u);
    return pt(x + Math.cos(a + Math.PI / 2) * k, y + Math.sin(a + Math.PI / 2) * k);
  };
  const r = 7;
  const N = 40;
  let left = "";
  let right = "";
  for (let i = 0; i <= N; i++) {
    left += (i ? "L" : "M") + off(i / N, -r);
    right = "L" + off(i / N, r) + right;
  }
  const body = left + right.replace(/^L/, "L") + "Z";
  let stripes = "";
  let thin = "";
  const step = 0.09;
  for (let u = 0.02; u < 0.97; u += step) {
    const u1 = Math.min(u + step * 0.42, 0.99);
    const sl = 0.03;
    stripes += `M${off(u, -r)}L${off(u1, -r)}L${off(Math.min(u1 + sl, 1), r)}L${off(Math.min(u + sl, 1), r)}Z`;
    const v = Math.min(u + step * 0.7, 0.98);
    thin += `M${off(v, -r)}L${off(Math.min(v + sl, 1), r)}`;
  }
  let shine = "";
  for (let i = 0; i <= 24; i++) shine += (i ? "L" : "M") + off(0.05 + (i / 24) * 0.85, -3.8);
  return [
    { d: body, f: W, s: INK, w: 1, o: 0.95 },
    { d: stripes, f: 0 },
    { d: thin, s: 1, w: 1.4, line: true },
    { d: shine, s: W, w: 1.6, line: true, o: 0.6 },
  ];
}

function pinecone(): Prim[] {
  let scales = "";
  let tips = "";
  const cy = 58;
  const rx = 21;
  const ry = 32;
  const rows: string[] = [];
  for (let row = 0, y = cy - ry + 6; y < cy + ry - 2; row++, y += 6.5) {
    const hw = rx * Math.sqrt(Math.max(0, 1 - ((y - cy) / ry) ** 2));
    const n = Math.max(2, Math.round((hw * 2) / 9));
    const sw = (hw * 2) / n;
    let r = "";
    for (let j = 0; j < n; j++) {
      const x = 50 - hw + sw * (j + 0.5) + (row % 2 ? sw * 0.25 : -sw * 0.25);
      const h = 7 + 3 * Math.sin((Math.PI * (y - cy + ry)) / (2 * ry));
      r += `M${pt(x - sw / 2, y)}Q${pt(x - sw / 2, y + h)} ${pt(x, y + h)}Q${pt(x + sw / 2, y + h)} ${pt(x + sw / 2, y)}Z`;
      tips += `M${pt(x - sw * 0.3, y + h - 2)}Q${pt(x, y + h + 0.5)} ${pt(x + sw * 0.3, y + h - 2)}`;
    }
    rows.push(r);
  }
  for (const r of rows.reverse()) scales += r;
  return [
    { d: "M50 28L50 18Q52 12 60 8", s: BARK, w: 3, line: true },
    { d: "M60 8L72 2M60 8L76 8M60 8L74 14M58 10L66 18M56 12L44 4M56 12L40 10", s: 1, w: 1.6, line: true },
    { d: ell(50, cy, rx, ry), f: SCALE_EDGE },
    { d: scales, f: SCALE, s: SCALE_EDGE, w: 0.9 },
    { d: tips, s: SCALE_TIP, w: 1.1, line: true, o: 0.85 },
  ];
}

function pumpkin(): Prim[] {
  const lobes: [number, number, number][] = [
    [24, 17, 28],
    [76, 17, 28],
    [36, 18, 31],
    [64, 18, 31],
    [50, 19, 33],
  ];
  let hl = "";
  for (const [x, rx, ry] of lobes) hl += `M${pt(x - rx * 0.55, 60 - ry * 0.45)}Q${pt(x - rx * 0.8, 60)} ${pt(x - rx * 0.5, 60 + ry * 0.5)}`;
  return [
    ...lobes.map(([x, rx, ry]) => ({ d: ell(x, 60, rx, ry), f: 0 as const })),
    { d: lobes.map(([x, rx, ry]) => ell(x, 60, rx, ry)).join(""), s: INK, w: 1, line: true, o: 0.22 },
    { d: hl, s: W, w: 1.8, line: true, o: 0.35 },
    { d: "M46 30C45 20 47 13 54 9L58 13C53 16 52 22 53 30Z", f: VINE },
    { d: "M48 28L49 18M51 28L52 16", s: INK, w: 0.8, line: true, o: 0.3 },
    { d: "M55 12C64 4 76 6 74 14C72 20 64 18 66 13C67 10 71 11 70 14", s: VINE, w: 1.6, line: true },
    { d: "M54 22C62 16 76 18 80 26C72 30 60 30 54 22Z", f: VINE, o: 0.9 },
    { d: "M54 22L78 26M62 21L64 25M70 22L71 27", s: W, w: 0.8, line: true, o: 0.4 },
  ];
}

function bat(): Prim[] {
  const wing = "M46 46Q38 30 28 30Q16 28 4 40Q12 42 14 54Q20 48 26 60Q32 52 40 58Q42 52 46 54Z";
  const bones = "M44 46L28 31L4 40M28 31L14 54M28 31L26 60M30 34L40 58";
  const mirrorPath = (d: string) => {
    let isX = true;
    return d.replace(/-?\d+(?:\.\d+)?/g, (m) => {
      const v = Number(m);
      const out = isX ? String(n1(100 - v)) : m;
      isX = !isX;
      return out;
    });
  };
  return [
    { d: wing + mirrorPath(wing), f: 1 },
    { d: bones + mirrorPath(bones), s: 3, w: 1, line: true, o: 0.35 },
    { d: ell(50, 52, 7.5, 13), f: 1 },
    { d: circ(50, 37, 7) + poly([44, 34, 43, 24, 48, 31]) + poly([56, 34, 57, 24, 52, 31]), f: 1 },
    { d: "M49 58L51 58M47 62L53 62M48 66L52 66", s: 3, w: 0.8, line: true, o: 0.3 },
    { d: circ(47, 36, 1.4) + circ(53, 36, 1.4), f: 2 },
    { d: poly([48, 41, 49, 43.5, 50, 41]) + poly([50, 41, 51, 43.5, 52, 41]), f: W, o: 0.8 },
  ];
}

function web(): Prim[] {
  const spokes = 12;
  const cx = 44;
  const cy = 44;
  let rays = "";
  for (let i = 0; i < spokes; i++) {
    const a = (i * TAU) / spokes;
    rays += `M${pt(cx, cy)}L${pt(cx + Math.cos(a) * 50, cy + Math.sin(a) * 50)}`;
  }
  let spiral = "";
  let prev: [number, number] | null = null;
  const turns = 5;
  for (let k = 0; k <= turns * spokes; k++) {
    const a = (k * TAU) / spokes;
    const r = 5 + (k / (turns * spokes)) * 38;
    const p: [number, number] = [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
    if (prev) {
      const am = a - Math.PI / spokes;
      const rm = r * 0.86;
      spiral += `Q${pt(cx + Math.cos(am) * rm, cy + Math.sin(am) * rm)} ${pt(p[0], p[1])}`;
    } else spiral += `M${pt(p[0], p[1])}`;
    prev = p;
  }
  const legs = "M78 70L70 62L66 66M78 72L68 70L64 74M82 70L90 62L94 66M82 72L92 70L96 74M78 76L70 80L68 86M82 76L90 80L92 86M79 78L74 86L74 92M81 78L86 86L86 92";
  return [
    { d: rays, s: 1, w: 1, line: true, o: 0.85 },
    { d: spiral, s: 1, w: 1.1, line: true, o: 0.85 },
    { d: circ(62, 30, 1.6) + circ(30, 64, 1.4) + circ(58, 58, 1.2) + circ(24, 34, 1.3) + circ(70, 46, 1.1), f: 3, o: 0.9 },
    { d: "M80 0L80 66", s: 1, w: 0.8, line: true, o: 0.7 },
    { d: legs, s: INK, w: 1.6, line: true },
    { d: ell(80, 76, 5.5, 7) + circ(80, 68, 3.5), f: INK },
    { d: circ(78.8, 67.2, 0.8) + circ(81.2, 67.2, 0.8), f: 2 },
  ];
}

function moon(): Prim[] {
  return [
    { d: "M64 8A42 42 0 1 0 92 70A34 34 0 1 1 64 8Z", f: 3 },
    { d: "M60 13A36 36 0 1 0 85 68", s: INK, w: 0.9, line: true, o: 0.15 },
    { d: circ(24, 52, 5) + circ(33, 74, 3.6) + circ(30, 31, 3) + circ(47, 87, 2.6) + circ(19, 68, 2) + circ(42, 20, 1.8), f: INK, o: 0.13 },
    { d: circ(23, 51, 3.4) + circ(32.5, 73.5, 2.3), f: W, o: 0.3 },
    { d: star(78, 30, 7, 2.2, 4) + star(90, 50, 4, 1.4, 4) + star(66, 46, 3.5, 1.2, 4), f: 2 },
    { d: circ(86, 18, 1.2) + circ(72, 58, 1) + circ(94, 34, 0.9), f: 2 },
  ];
}

function leaf(): Prim[] {
  const outline = poly([50, 4, 56, 21, 64, 15, 62, 33, 78, 25, 74, 40, 93, 40, 80, 52, 87, 58, 66, 62, 71, 75, 54, 66, 52, 82, 48, 82, 46, 66, 29, 75, 34, 62, 13, 58, 20, 52, 7, 40, 26, 40, 22, 25, 38, 33, 36, 15, 44, 21]);
  const veins = "M50 96L50 66L50 8M50 66L84 42M50 66L16 42M50 66L68 70M50 66L32 70M50 40L60 24M50 40L40 24M50 52L72 40M50 52L28 40M66 55L76 52M34 55L24 52";
  return [
    { d: "M50 82L50 97", s: BARK, w: 2.5, line: true },
    { d: outline, f: 0 },
    { d: "M50 66L84 42L93 40L80 52L87 58L66 62L71 75L54 66Z", f: INK, o: 0.1 },
    { d: veins, s: 2, w: 1.3, line: true, o: 0.7 },
  ];
}

function blossom(): Prim[] {
  let veins = "";
  for (let i = 0; i < 5; i++) veins += rotatePath("M50 44L50 16M50 30L46 22M50 30L54 22", i * 72);
  let stamens = "";
  let tips = "";
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12 + 0.2;
    const r = i % 2 ? 15 : 12;
    stamens += `M${pt(50 + Math.cos(a) * 4, 50 + Math.sin(a) * 4)}L${pt(50 + Math.cos(a) * r, 50 + Math.sin(a) * r)}`;
    tips += circ(50 + Math.cos(a) * r, 50 + Math.sin(a) * r, 1.6);
  }
  return [
    { d: spin(petal(50, 50, 46, 26, 6), 5), f: 0 },
    { d: spin(petal(50, 50, 22, 12), 5), f: W, o: 0.3 },
    { d: veins, s: 1, w: 0.9, line: true, o: 0.3 },
    { d: stamens, s: 2, w: 1, line: true, o: 0.9 },
    { d: tips, f: 2 },
    { d: circ(50, 50, 4.5), f: 1 },
  ];
}

const HEART = "M50 88C20 66 6 48 10 30C14 12 38 8 50 28C62 8 86 12 90 30C94 48 80 66 50 88Z";
const HEART_IN = "M50 78C28 61 18 47 21 33C24 21 40 18 50 34C60 18 76 21 79 33C82 47 72 61 50 78Z";

function heart(): Prim[] {
  let scroll = "";
  for (const s of [-1, 1]) {
    const x = (v: number) => n1(50 + s * v);
    scroll += `M50 64C${x(10)} 58 ${x(16)} 50 ${x(14)} 42C${x(12)} 36 ${x(5)} 38 ${x(6)} 43C${x(7)} 47 ${x(11)} 46 ${x(10)} 43`;
    scroll += `M${x(14)} 42C${x(20)} 36 ${x(26)} 38 ${x(24)} 44`;
  }
  let lace = "";
  for (let i = 1; i < 18; i++) {
    const t = i / 18;
    const a = t * TAU;
    const hx = 16 * Math.sin(a) ** 3;
    const hy = 13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a);
    lace += circ(50 + hx * 2.25, 46 - hy * 2.25, 1.2);
  }
  return [
    { d: HEART, f: 0 },
    { d: HEART_IN, s: W, w: 1.4, line: true, o: 0.75 },
    { d: lace, f: W, o: 0.8 },
    { d: scroll, s: W, w: 1.3, line: true, o: 0.75 },
    { d: circ(50, 66, 2.2), f: W, o: 0.8 },
    { d: "M24 30C26 22 32 19 38 20C32 23 28 27 27 34Z", f: W, o: 0.35 },
  ];
}

function rose(): Prim[] {
  return [
    { d: "M50 70C50 80 48 88 50 98", s: 1, w: 3, line: true },
    { d: "M50 84C42 74 30 74 24 78C30 88 42 90 50 84ZM50 80C58 70 70 70 76 74C70 84 58 86 50 80Z", f: 1 },
    { d: "M50 84L30 79M50 80L70 75", s: 3, w: 0.8, line: true, o: 0.5 },
    { d: "M50 70C28 72 16 56 22 40C28 26 42 18 50 22C58 18 72 26 78 40C84 56 72 72 50 70Z", f: 0 },
    { d: "M50 64C34 64 26 52 30 42C34 32 44 28 50 32C56 28 66 32 70 42C74 52 66 64 50 64Z", f: INK, o: 0.12 },
    { d: "M50 58C38 58 34 48 38 41C42 34 48 34 50 38C52 34 58 34 62 41C66 48 62 58 50 58Z", f: 0 },
    { d: "M50 50C45 50 43 45 46 42C49 39 54 41 53 45C52 48 48 47 49 45", s: INK, w: 1.2, line: true, o: 0.35 },
    { d: "M22 40C30 46 40 46 46 42M78 40C70 46 60 46 54 42M30 30C38 36 44 36 48 33M30 58C38 62 46 60 50 58", s: INK, w: 0.9, line: true, o: 0.22 },
  ];
}

function lantern(): Prim[] {
  let ribs = "";
  for (const k of [-24, -12, 0, 12, 24]) ribs += `M50 21Q${50 + k * 1.45} 48 50 75`;
  let tassel = "";
  for (let i = -4; i <= 4; i++) tassel += `M50 88L${50 + i * 1.4} 99`;
  return [
    { d: "M50 1L50 13", s: 2, w: 2.2, line: true },
    { d: ell(50, 48, 35, 29), f: 0 },
    { d: ribs, s: 2, w: 1.4, line: true, o: 0.8 },
    { d: ell(50, 48, 35, 29), s: 2, w: 1.6, line: true },
    { d: circ(50, 48, 11), f: 2 },
    { d: spin(petal(50, 48, 9, 4), 6, 50, 48), f: 0 },
    { d: circ(50, 48, 2), f: 2 },
    { d: rect(36, 12, 28, 9, 2) + rect(36, 75, 28, 9, 2), f: 2 },
    { d: "M38 16.5L62 16.5M38 79.5L62 79.5", s: INK, w: 0.9, line: true, o: 0.3 },
    { d: circ(41, 16.5, 1) + circ(50, 16.5, 1) + circ(59, 16.5, 1) + circ(41, 79.5, 1) + circ(50, 79.5, 1) + circ(59, 79.5, 1), f: 3 },
    { d: "M50 84L50 88", s: 2, w: 2, line: true },
    { d: circ(50, 88, 2.4), f: 2 },
    { d: tassel, s: 0, w: 1.2, line: true },
    { d: "M24 34C22 42 22 54 26 62C24 52 24 44 28 36Z", f: W, o: 0.3 },
  ];
}

function rangoli(): Prim[] {
  return [
    { d: spin(petal(50, 50, 47, 9), 16), f: 0 },
    { d: dots(50, 50, 38, 16, 1.8, -Math.PI / 2 + Math.PI / 16), f: 3 },
    { d: spin(petal(50, 50, 33, 14, 4), 8, 50, 50, 22.5), f: 2 },
    { d: spin(petal(50, 50, 22, 8), 8), f: 1 },
    { d: dots(50, 50, 18, 8, 1.4, -Math.PI / 2 + Math.PI / 8), f: W, o: 0.9 },
    { d: star(50, 50, 11, 6, 8), f: 0 },
    { d: circ(50, 50, 5), f: 2 },
    { d: circ(50, 50, 2), f: W },
  ];
}

function diya(): Prim[] {
  let scallop = "M12 62";
  for (let i = 0; i < 8; i++) scallop += `Q${n1(12 + i * 9.5 + 4.75)} 69 ${n1(12 + (i + 1) * 9.5)} 62`;
  return [
    { d: "M50 60C38 48 42 30 50 10C58 30 62 48 50 60Z", f: 2 },
    { d: "M50 58C44 50 46 40 50 30C54 40 56 50 50 58Z", f: W, o: 0.65 },
    { d: "M50 58L50 54", s: INK, w: 1.4, line: true, o: 0.6 },
    { d: "M10 60C18 88 82 88 90 60Z", f: 0 },
    { d: scallop, s: 2, w: 1.6, line: true },
    { d: dotsOnCurve(18, 74, 50, 86, 82, 74, 9, 1.4), f: 2 },
    { d: spin(petal(50, 77, 6, 2.6), 6, 50, 77) + circ(30, 74, 2.2) + circ(70, 74, 2.2), f: 3 },
    { d: ell(50, 60, 40, 5), f: 1 },
    { d: "M36 88L64 88L60 94L40 94Z", f: 0 },
  ];
}

function firework(): Prim[] {
  const burst = (cx: number, cy: number, r: number, n: number) => {
    let rays = "";
    let ends = "";
    for (let i = 0; i < n; i++) {
      const a = (i * TAU) / n;
      const r0 = r * 0.28;
      rays += `M${pt(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0)}Q${pt(cx + Math.cos(a + 0.12) * r * 0.6, cy + Math.sin(a + 0.12) * r * 0.6 + 2)} ${pt(cx + Math.cos(a) * r, cy + Math.sin(a) * r + 3)}`;
      ends += circ(cx + Math.cos(a) * (r + 3), cy + Math.sin(a) * (r + 3) + 3, r * 0.06);
    }
    return { rays, ends };
  };
  const a = burst(46, 42, 36, 18);
  const b = burst(82, 76, 14, 10);
  const c = burst(18, 80, 11, 8);
  return [
    { d: "M46 98Q44 80 46 60", s: 2, w: 1, line: true, o: 0.5 },
    { d: a.rays, s: 0, w: 1.8, line: true },
    { d: b.rays + c.rays, s: 1, w: 1.4, line: true },
    { d: a.ends, f: 2 },
    { d: b.ends + c.ends, f: 2 },
    { d: star(46, 42, 7, 2.2, 8), f: 2 },
    { d: circ(70, 18, 1.2) + circ(20, 22, 1) + circ(90, 40, 1.1) + circ(8, 50, 0.9), f: 2 },
  ];
}

function gift(): Prim[] {
  let polka = "";
  for (let y = 50; y < 92; y += 10) for (let x = 18 + ((y / 10) % 2) * 5; x < 86; x += 10) if (Math.abs(x - 50) > 9) polka += circ(x, y, 1.8);
  return [
    { d: rect(12, 42, 76, 52, 3), f: 0 },
    { d: polka, f: 3, o: 0.6 },
    { d: rect(8, 32, 84, 13, 3), f: 0 },
    { d: rect(8, 42, 84, 3), f: INK, o: 0.15 },
    { d: rect(44, 32, 12, 62), f: 1 },
    { d: "M46 32L46 94M54 32L54 94", s: W, w: 0.8, line: true, o: 0.45 },
    { d: "M50 31C42 12 22 10 24 22C26 30 40 31 50 31ZM50 31C58 12 78 10 76 22C74 30 60 31 50 31Z", f: 1 },
    { d: "M50 31C44 19 32 16 31 22M50 31C56 19 68 16 69 22", s: INK, w: 1, line: true, o: 0.25 },
    { d: "M47 31L38 44L43 42L45 47L49 32ZM53 31L62 44L57 42L55 47L51 32Z", f: 1, o: 0.95 },
    { d: ell(50, 30, 5, 4), f: 1 },
    { d: "M72 58L86 64L82 74L68 68Z", f: 3 },
    { d: circ(74, 62, 1.4), f: INK, o: 0.5 },
    { d: "M74 62Q66 52 58 50", s: INK, w: 0.8, line: true, o: 0.45 },
  ];
}

function crescent(): Prim[] {
  return [
    { d: "M60 8A42 42 0 1 0 92 66A32 32 0 1 1 60 8Z", f: 1 },
    { d: "M56 14A36 36 0 1 0 84 66", s: 2, w: 1.2, line: true, o: 0.7 },
    { d: dotsOnCurve(26, 26, 8, 60, 34, 86, 6, 1.3), f: 2 },
    { d: "M76 32L76 44", s: 2, w: 0.9, line: true, o: 0.7 },
    { d: star(76, 50, 7, 2.8, 8), f: 2 },
    { d: star(76, 50, 3.4, 1.4, 8, -67.5), f: W, o: 0.7 },
    { d: star(88, 20, 4, 1.4, 4) + star(64, 70, 3, 1.1, 4), f: 2 },
  ];
}

/** Detailed versions replace the simple ones; new ids extend the library. */
export const ORNATE: Record<string, Prim[]> = {
  holly: holly(),
  bauble: bauble(),
  star: starOrnate(),
  snowflake: snowflakeOrnate(),
  pine: pine(),
  poinsettia: poinsettia(),
  bell: bell(),
  candyCane: candyCane(),
  pinecone: pinecone(),
  pumpkin: pumpkin(),
  bat: bat(),
  web: web(),
  moon: moon(),
  leaf: leaf(),
  blossom: blossom(),
  heart: heart(),
  rose: rose(),
  lantern: lantern(),
  rangoli: rangoli(),
  diya: diya(),
  firework: firework(),
  gift: gift(),
  crescent: crescent(),
};


// ——— Frost, icicles and stockings ———

const ICE = "#d6e9f6";
const ICE_EDGE = "#8fb3cf";
const ICE_DEEP = "#9fc3dd";
const SNOWCAP = "#f4f8fc";

/** One arm (pointing up from the centre) repeated six times. */
const six = (arm: string) => spin(arm, 6);

/** Stellar dendrite: broad arms ending in hexagonal plates, with side plates. */
function snowStellar(): Prim[] {
  const plate = (cx: number, cy: number, r: number) =>
    poly([cx, cy - r, cx + r * 0.87, cy - r * 0.5, cx + r * 0.87, cy + r * 0.5, cx, cy + r, cx - r * 0.87, cy + r * 0.5, cx - r * 0.87, cy - r * 0.5]);
  const arm = "M50 42L50 14M50 30L41 25M50 30L59 25M50 22L44 18.5M50 22L56 18.5";
  return [
    { d: six(arm), s: 0, w: 3, line: true },
    { d: six(plate(50, 10, 5.5)), f: 0 },
    { d: six(plate(50, 10, 2.6)), f: W, o: 0.55 },
    { d: six(plate(40.5, 24.5, 2.6) + plate(59.5, 24.5, 2.6)), f: 0 },
    { d: plate(50, 50, 9), f: 0 },
    { d: plate(50, 50, 6) + six("M50 44L50 41"), s: W, w: 1, line: true, o: 0.7 },
  ];
}

/** Fern-like dendrite: long arms with many fine parallel side branches. */
function snowFern(): Prim[] {
  let fine = "";
  for (let y = 40; y > 8; y -= 3.2) {
    const len = 2.5 + (40 - y) * 0.22 - Math.max(0, (22 - y) * 0.45);
    if (len < 1.5) continue;
    fine += `M50 ${n1(y)}L${pt(50 - len * 0.87, y - len * 0.5)}M50 ${n1(y)}L${pt(50 + len * 0.87, y - len * 0.5)}`;
  }
  return [
    { d: six("M50 46L50 4"), s: 0, w: 2.6, line: true },
    { d: six(fine), s: 0, w: 1.1, line: true },
    { d: circ(50, 50, 4.5), f: 0 },
    { d: six(poly([50, 1, 52, 4.5, 50, 7, 48, 4.5])), f: 0 },
  ];
}

/** Hexagonal plate crystal with ridges and a sectored pattern. */
function snowPlate(): Prim[] {
  const hex = (r: number, rot = -90) => star(50, 50, r, r, 6, rot);
  let ridges = "";
  for (let i = 0; i < 6; i++) ridges += rotatePath("M50 50L50 10", i * 60);
  return [
    { d: hex(42), f: 0, o: 0.25 },
    { d: hex(42), s: 0, w: 2.4, line: true },
    { d: hex(31), s: 0, w: 1.4, line: true, o: 0.9 },
    { d: hex(20), s: 0, w: 1.4, line: true, o: 0.9 },
    { d: ridges, s: 0, w: 1.8, line: true },
    { d: six("M50 22L45 16M50 22L55 16M50 33L46 28M50 33L54 28"), s: 0, w: 1.1, line: true },
    { d: hex(8), f: 0 },
    { d: six(circ(50, 6, 1.6)), f: 0 },
  ];
}

/** Needle-and-arrow crystal with an inner six-pointed outline. */
function snowArrow(): Prim[] {
  const tri = (r: number, rot: number) => star(50, 50, r, r, 3, rot);
  return [
    { d: six("M50 44L50 6M50 14L44 20M50 14L56 20M50 24L46 28M50 24L54 28"), s: 0, w: 2.4, line: true },
    { d: tri(20, -90) + tri(20, 90), s: 0, w: 1.6, line: true },
    { d: six(poly([50, 2, 55, 10, 50, 8, 45, 10])), f: 0 },
    { d: circ(50, 50, 4), f: 0 },
    { d: six(circ(50, 34, 1.4)), f: 0 },
  ];
}

/** Frosted glass bauble with an etched snowflake and frost speckles. */
function frostBauble(): Prim[] {
  let speckle = "";
  const rand = (i: number) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;
  for (let i = 0; i < 26; i++) {
    const a = rand(i) * TAU;
    const r = 18 + rand(i + 50) * 13;
    speckle += circ(50 + Math.cos(a) * r, 60 + Math.sin(a) * r, 0.6 + rand(i + 99) * 0.9);
  }
  const flake = spin("M50 60L50 40M50 52L45 47M50 52L55 47M50 45L47 42M50 45L53 42", 6, 50, 60);
  return [
    { d: "M50 15C42 3 58 0 50 13", s: 2, w: 2.2, line: true },
    { d: circ(50, 60, 33), f: 0 },
    { d: circ(50, 60, 33), f: W, o: 0.18 },
    { d: "M20 46Q50 30 80 46", s: W, w: 5, line: true, o: 0.35 },
    { d: flake, s: W, w: 1.8, line: true, o: 0.9 },
    { d: circ(50, 60, 2.6), f: W, o: 0.9 },
    { d: speckle, f: W, o: 0.75 },
    { d: "M22 66Q50 84 78 66", s: W, w: 1, line: true, o: 0.5 },
    { d: poly([41, 14, 59, 14, 57, 27, 43, 27]), f: 2 },
    { d: "M44 15L45 26M48 15L48.5 26M52 15L51.5 26M56 15L55 26", s: INK, w: 0.8, line: true, o: 0.3 },
    { d: "M28 52C28 40 36 33 44 31C37 37 33 44 32 54Z", f: W, o: 0.5 },
  ];
}

/** A cluster of icicles hanging from a snowy ledge. */
function icicleCluster(): Prim[] {
  const spikes: [number, number, number][] = [
    [16, 46, 6],
    [28, 78, 8],
    [40, 58, 6],
    [52, 94, 9],
    [64, 66, 7],
    [76, 84, 8],
    [88, 50, 6],
  ];
  let body = "";
  let shade = "";
  let shine = "";
  let drops = "";
  for (const [x, len, hw] of spikes) {
    body += `M${x - hw} 20C${x - hw * 0.8} ${n1(20 + len * 0.4)} ${x - 1} ${n1(len - 4)} ${x} ${len}C${x + 1} ${n1(len - 4)} ${x + hw * 0.8} ${n1(20 + len * 0.4)} ${x + hw} 20Z`;
    shade += `M${x + hw * 0.15} 20C${x + hw * 0.2} ${n1(20 + len * 0.4)} ${x + 0.5} ${n1(len - 6)} ${x} ${len}C${x + 1} ${n1(len - 4)} ${x + hw * 0.8} ${n1(20 + len * 0.4)} ${x + hw} 20Z`;
    shine += `M${n1(x - hw * 0.45)} 24L${n1(x - hw * 0.12)} ${n1(20 + (len - 20) * 0.6)}`;
    drops += ell(x, len + 4.5, 1.3, 1.9);
  }
  let rings = "";
  for (const [x, len, hw] of spikes) for (let y = 30; y < len - 10; y += 11) rings += `M${n1(x - hw * 0.6 * (1 - (y - 20) / len))} ${y}Q${x} ${y + 1.6} ${n1(x + hw * 0.6 * (1 - (y - 20) / len))} ${y}`;
  return [
    { d: body, f: ICE, s: ICE_EDGE, w: 1 },
    { d: shade, f: ICE_DEEP, o: 0.45 },
    { d: rings, s: ICE_EDGE, w: 0.7, line: true, o: 0.6 },
    { d: shine, s: W, w: 1.6, line: true, o: 0.85 },
    { d: drops, f: ICE, s: ICE_EDGE, w: 0.6 },
    { d: "M4 22C4 12 12 8 20 12C26 4 38 4 44 10C52 2 66 4 70 12C78 6 92 8 96 18L96 24L4 24Z", f: SNOWCAP, s: ICE_EDGE, w: 1 },
    { d: "M10 16C16 12 22 13 26 16M48 10C54 7 60 8 64 12M76 12C82 10 88 12 92 16", s: W, w: 1.4, line: true, o: 0.9 },
  ];
}

// Stocking: toe to the left, heel bottom-right, cuff on top.
const SOCK = "M34 26L66 26L66 62C66 81 57 93 42 93L24 93C10 93 7 76 20 71L34 65Z";
const HEEL = "M66 60C66 80 57 93 44 93C51 85 55 76 54 62Z";
const TOE = "M24 93C10 93 7 76 20 71L28 68C23 77 24 88 32 93Z";

function cuff(): Prim[] {
  let scallop = "M30 28";
  for (let i = 0; i < 6; i++) scallop += `Q${n1(30 + i * 6.67 + 3.33)} 33 ${n1(30 + (i + 1) * 6.67)} 28`;
  return [
    { d: "M37 12C31 2 43 -1 41 12", s: INK, w: 1.6, line: true, o: 0.7 },
    { d: rect(30, 11, 40, 17, 5) + scallop + "L70 28L30 28Z", f: W, s: ICE_EDGE, w: 0.8 },
    { d: circ(36, 17, 1.6) + circ(45, 21, 1.4) + circ(55, 16, 1.6) + circ(63, 22, 1.4) + circ(50, 13.5, 1.1), f: ICE_DEEP, o: 0.45 },
  ];
}

function stockingStripes(): Prim[] {
  let stripes = "";
  for (let y = 33; y < 62; y += 9) stripes += rect(34, y, 32, 4.2);
  stripes += "M34 66L41 63L45 72L28 79L24 73Z";
  return [
    { d: SOCK, f: 0 },
    { d: stripes, f: W, o: 0.92 },
    { d: HEEL + TOE, f: 1 },
    { d: SOCK, s: INK, w: 1, line: true, o: 0.25 },
    ...cuff(),
  ];
}

function stockingKnit(): Prim[] {
  let zig = "";
  for (const y of [36, 58]) {
    zig += "M34 " + y;
    for (let i = 1; i <= 8; i++) zig += `L${34 + i * 4} ${i % 2 ? y - 3.5 : y}`;
  }
  const flake = spin("M50 47L50 40M50 43.5L47.5 41M50 43.5L52.5 41", 6, 50, 47);
  return [
    { d: SOCK, f: 1 },
    { d: rect(34, 31, 32, 9) + rect(34, 53, 32, 9), f: 0 },
    { d: zig, s: W, w: 1.4, line: true },
    { d: flake, s: W, w: 1.4, line: true },
    { d: circ(40, 47, 1.2) + circ(60, 47, 1.2) + circ(30, 80, 1.3) + circ(38, 86, 1.3) + circ(48, 82, 1.3) + circ(56, 76, 1.3), f: W, o: 0.9 },
    { d: HEEL + TOE, f: 0 },
    { d: SOCK, s: INK, w: 1, line: true, o: 0.25 },
    ...cuff(),
  ];
}

function stockingDots(): Prim[] {
  let polka = "";
  for (let y = 34; y < 62; y += 8) for (let x = 39 + ((y / 8) % 2) * 4; x < 64; x += 8) polka += circ(x, y, 1.7);
  polka += circ(30, 78, 1.7) + circ(40, 74, 1.7) + circ(36, 84, 1.7) + circ(48, 84, 1.7);
  return [
    { d: SOCK, f: 2 },
    { d: polka, f: W, o: 0.85 },
    { d: HEEL + TOE, f: 0 },
    { d: "M46 93C51 86 54 78 54 70", s: INK, w: 0.8, line: true, o: 0.25 },
    { d: SOCK, s: INK, w: 1, line: true, o: 0.25 },
    { d: star(50, 46, 6, 2.4, 5), f: 0 },
    ...cuff(),
  ];
}

Object.assign(ORNATE, {
  snowStellar: snowStellar(),
  snowFern: snowFern(),
  snowPlate: snowPlate(),
  snowArrow: snowArrow(),
  frostBauble: frostBauble(),
  icicles: icicleCluster(),
  stocking: stockingStripes(),
  stockingKnit: stockingKnit(),
  stockingDots: stockingDots(),
});
