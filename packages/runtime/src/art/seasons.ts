/**
 * Ornaments for the collections beyond Christmas: Hanukkah, New Year,
 * St. Patrick's Day, Easter, Mother's and Father's Day, Graduation, the US
 * patriotic holidays, Summer, Back to School, Halloween, Thanksgiving and Sale.
 * Original drawings generated from code in a 100×100 box. Paint numbers are
 * palette indices (0 primary, 1 secondary, 2 accent, 3 light).
 */
import { box, dots, ellC, n1, petal, pt, ringSeg, roundPetal, sampled, spin, TAU, xf } from "./draw";
import { circ, ell, poly, rect, rotatePath, star, type Prim } from "./prims";

const W = "#ffffff";
const INK = "#2b2b2b";
const LEAF = "#4f8a43";
const LEAF_DARK = "#356b2e";
const WOOD = "#8a5a35";
const STEEL = "#8c96a3";
const FLAME = "#ffb52e";
const HEART = "M50 88C20 66 6 48 10 30C14 12 38 8 50 28C62 8 86 12 90 30C94 48 80 66 50 88Z";

const rot = (d: string, deg: number, cx = 50, cy = 50) => rotatePath(d, deg, cx, cy);
const flame = (x: number, y: number, h: number) =>
  `M${pt(x, y - h)}C${pt(x + h * 0.42, y - h * 0.45)} ${pt(x + h * 0.36, y)} ${pt(x, y)}C${pt(x - h * 0.36, y)} ${pt(x - h * 0.42, y - h * 0.45)} ${pt(x, y - h)}Z`;

// ——— Winter holidays / New Year ———

export function sparkle(): Prim[] {
  return [
    { d: star(44, 54, 42, 7, 4), f: 2 },
    { d: star(44, 54, 22, 4, 4, -45), f: 3, o: 0.75 },
    { d: star(80, 20, 14, 2.6, 4) + star(82, 80, 9, 1.8, 4), f: 2 },
    { d: circ(44, 54, 3.2) + circ(80, 20, 1.4), f: W },
    { d: circ(20, 18, 2) + circ(66, 40, 1.4) + circ(16, 86, 1.6), f: 2, o: 0.8 },
  ];
}

export function menorah(): Prim[] {
  const xs = [8, 18.5, 29, 39.5, 60.5, 71, 81.5, 92];
  let arms = "";
  for (let k = 1; k <= 4; k++) {
    const r = k * 10.5;
    arms += `M${pt(50 - r, 30)}C${pt(50 - r, 30 + r * 1.1)} ${pt(50 + r, 30 + r * 1.1)} ${pt(50 + r, 30)}`;
  }
  let candles = "";
  let cups = "";
  let flames = "";
  let cores = "";
  for (const x of xs) {
    candles += rect(x - 2.2, 16, 4.4, 12);
    cups += rect(x - 3.4, 27.5, 6.8, 3.2);
    flames += flame(x, 15, 9);
    cores += flame(x, 14.5, 4.5);
  }
  return [
    { d: arms, s: 2, w: 3.2, line: true },
    { d: rect(48.2, 24, 3.6, 64), f: 2 },
    { d: poly([36, 95, 64, 95, 58, 87, 42, 87]) + rect(30, 94, 40, 4), f: 2 },
    { d: circ(50, 41.6, 2.4) + circ(50, 53.1, 2.4) + circ(50, 64.6, 2.4) + circ(50, 76.2, 2.4), f: 2 },
    { d: cups + rect(46.4, 22, 7.2, 3.2), f: 2 },
    { d: candles + rect(47.8, 8, 4.4, 14), f: 0 },
    { d: candles.replace(/M([\d.]+) /g, (_, x) => `M${n1(Number(x) + 0.8)} `), f: W, o: 0.25 },
    { d: flames + flame(50, 7, 9), f: FLAME, glow: true },
    { d: cores + flame(50, 6.5, 4.5), f: W, o: 0.8 },
    { d: "M42 91L58 91", s: INK, w: 0.8, line: true, o: 0.25 },
  ];
}

export function dreidel(): Prim[] {
  return [
    { d: rect(46, 4, 8, 18, 2), f: 2 },
    { d: poly([20, 30, 50, 22, 80, 30, 50, 38]), f: 3 },
    { d: poly([20, 30, 50, 38, 50, 96, 20, 64]), f: 0 },
    { d: poly([50, 38, 80, 30, 80, 64, 50, 96]), f: 0 },
    { d: poly([50, 38, 80, 30, 80, 64, 50, 96]), f: INK, o: 0.2 },
    { d: "M20 30L50 38L80 30M50 38L50 96", s: 2, w: 1.4, line: true, o: 0.8 },
    { d: "M28 46L40 49L40 66M28 66L40 69", s: W, w: 2.6, line: true },
    { d: "M60 50L70 47M65 48.5L65 66L59 70", s: W, w: 2.4, line: true, o: 0.85 },
    { d: "M23 34L23 60", s: W, w: 1.6, line: true, o: 0.4 },
    { d: "M47 8L47 20", s: W, w: 1, line: true, o: 0.45 },
  ];
}

export function starOfDavid(): Prim[] {
  const up = poly([50, 6, 89, 73, 11, 73]);
  const down = poly([50, 94, 11, 27, 89, 27]);
  return [
    { d: up + down, s: 0, w: 7, line: true },
    { d: up + down, s: 3, w: 1.6, line: true, o: 0.7 },
    { d: poly([50, 28, 69, 39, 69, 61, 50, 72, 31, 61, 31, 39]), f: 2, o: 0.35 },
    { d: dots(50, 50, 44, 6, 2.6) , f: 2 },
    { d: star(50, 50, 7, 2.5, 6), f: 2 },
  ];
}

export function gelt(): Prim[] {
  let ridge = "";
  for (let i = 0; i < 36; i++) {
    const a = (i * TAU) / 36;
    ridge += `M${pt(50 + Math.cos(a) * 36, 50 + Math.sin(a) * 36)}L${pt(50 + Math.cos(a) * 40, 50 + Math.sin(a) * 40)}`;
  }
  return [
    { d: circ(52, 53, 41), f: INK, o: 0.15 },
    { d: circ(50, 50, 41), f: 2 },
    { d: ridge, s: INK, w: 1, line: true, o: 0.25 },
    { d: circ(50, 50, 31), s: INK, w: 1.2, line: true, o: 0.25 },
    { d: circ(50, 50, 31), s: W, w: 1.2, line: true, o: 0.45 },
    { d: star(51, 51, 17, 7, 5), f: INK, o: 0.2 },
    { d: star(50, 50, 17, 7, 5), f: 2 },
    { d: star(50, 50, 17, 7, 5), s: W, w: 1, line: true, o: 0.6 },
    { d: "M22 36C26 24 36 16 48 14C38 20 30 28 27 40Z", f: W, o: 0.45 },
  ];
}

export function champagne(): Prim[] {
  const glass = (deg: number, cx: number) => {
    const bowl = `M${cx - 9} 14L${cx + 9} 14C${cx + 10} 34 ${cx + 8} 50 ${cx} 54C${cx - 8} 50 ${cx - 10} 34 ${cx - 9} 14Z`;
    const wine = `M${cx - 8.6} 26L${cx + 8.6} 26C${cx + 9} 38 ${cx + 7} 49 ${cx} 52C${cx - 7} 49 ${cx - 9} 38 ${cx - 8.6} 26Z`;
    const stem = `M${cx - 1.2} 54L${cx + 1.2} 54L${cx + 1.2} 84L${cx - 1.2} 84Z`;
    const foot = `M${cx - 11} 88C${cx - 11} 84 ${cx + 11} 84 ${cx + 11} 88Z`;
    const bubbles = ellC(cx - 2, 46, 1.1, 1.1) + ellC(cx + 3, 40, 0.9, 0.9) + ellC(cx - 1, 34, 1, 1) + ellC(cx + 2, 30, 0.8, 0.8);
    const shine = `M${cx - 6} 17C${cx - 7} 28 ${cx - 6} 38 ${cx - 3} 46`;
    return {
      bowl: rot(bowl, deg, cx, 88),
      wine: rot(wine, deg, cx, 88),
      metal: rot(stem + foot, deg, cx, 88),
      bubbles: rot(bubbles, deg, cx, 88),
      shine: rot(shine, deg, cx, 88),
    };
  };
  const a = glass(-14, 40);
  const b = glass(14, 60);
  return [
    { d: a.bowl + b.bowl, f: "#eef4f8", o: 0.85 },
    { d: a.wine + b.wine, f: 2 },
    { d: a.bubbles + b.bubbles, f: W, o: 0.85 },
    { d: a.bowl + b.bowl, s: "#9fb3c8", w: 1.4, line: true },
    { d: a.metal + b.metal, f: "#c9d6e0", s: "#9fb3c8", w: 0.8 },
    { d: a.shine + b.shine, s: W, w: 1.4, line: true, o: 0.8 },
    { d: star(50, 9, 9, 2, 4), f: 2 },
    { d: circ(36, 4, 1.4) + circ(66, 5, 1.2) + circ(28, 10, 1), f: 2, o: 0.8 },
  ];
}

// ——— St. Patrick's Day ———

/** A heart-shaped leaf with its tip at (cx, cy), pointing up, `s` = scale. */
const heartLeaf = (cx: number, cy: number, s: number, deg: number) =>
  rot(xf(HEART, (x, y) => [cx + (x - 50) * s, cy + (y - 88) * s]), deg, cx, cy);

export function shamrock(): Prim[] {
  const leaves = heartLeaf(50, 50, 0.46, 0) + heartLeaf(50, 50, 0.46, 120) + heartLeaf(50, 50, 0.46, 240);
  const inner = heartLeaf(50, 46.5, 0.3, 0) + rot(heartLeaf(50, 46.5, 0.3, 0), 120, 50, 50) + rot(heartLeaf(50, 46.5, 0.3, 0), 240, 50, 50);
  let veins = "";
  for (const deg of [0, 120, 240]) veins += rot("M50 50L50 24", deg, 50, 50);
  return [
    { d: "M50 52C52 68 58 82 70 94", s: 0, w: 4.5, line: true },
    { d: leaves, f: 0 },
    { d: inner, f: 1, o: 0.55 },
    { d: veins, s: W, w: 1.4, line: true, o: 0.55 },
    { d: circ(50, 50, 3), f: 0 },
    { d: "M32 22C34 16 40 14 44 16C40 18 37 21 36 26Z", f: W, o: 0.45 },
  ];
}

export function rainbow(): Prim[] {
  const bands = ["#e5484d", "#f5a623", "#f2d544", "#46b06d", "#3d8fe0", "#7b5bd6"];
  const out: Prim[] = bands.map((c, i) => {
    const r = 42 - i * 4.6;
    return { d: `M${pt(50 - r, 74)}A${r} ${r} 0 0 1 ${pt(50 + r, 74)}`, s: c, w: 4.8, line: true };
  });
  const cloud = (x: number) => circ(x - 7, 76, 7) + circ(x + 2, 72, 9) + circ(x + 10, 77, 6.5) + rect(x - 12, 76, 26, 8, 4);
  out.push({ d: cloud(10) + cloud(88), f: W, s: "#c8d3dc", w: 1.4 });
  out.push({ d: cloud(10) + cloud(88), f: W });
  out.push({ d: star(80, 18, 6, 1.6, 4) + star(22, 20, 4, 1.2, 4), f: 2 });
  return out;
}

export function potOfGold(): Prim[] {
  let coins = "";
  let rims = "";
  const heap: [number, number][] = [[24, 47], [34, 42], [45, 39], [56, 40], [66, 43], [76, 47], [30, 50], [41, 48], [52, 47], [63, 49], [72, 51], [47, 31], [38, 35], [58, 33]];
  for (const [x, y] of heap) {
    coins += circ(x, y, 6.5);
    rims += circ(x, y, 4.4);
  }
  return [
    { d: coins, f: 2 },
    { d: rims, s: INK, w: 0.8, line: true, o: 0.25 },
    { d: "M15 52L85 52C88 72 76 92 50 92C24 92 12 72 15 52Z", f: INK },
    { d: rect(20, 88, 10, 7, 2) + rect(70, 88, 10, 7, 2), f: INK },
    { d: ell(50, 52, 37, 7), f: "#3f3f3f" },
    { d: ell(50, 51, 33, 4.5), f: 2 },
    { d: "M22 60C24 74 32 84 42 87", s: W, w: 2, line: true, o: 0.25 },
    { d: star(64, 24, 7, 1.8, 4) + star(28, 30, 4.5, 1.2, 4), f: W },
    { d: "M15 52C8 50 6 58 13 60M85 52C92 50 94 58 87 60", s: INK, w: 3, line: true },
  ];
}

export function horseshoe(): Prim[] {
  const u = "M28 14C10 40 14 84 50 86C86 84 90 40 72 14";
  let nails = "";
  for (const t of [0.12, 0.27, 0.42, 0.58, 0.73, 0.88]) {
    const a = Math.PI * (1.08 - t * 1.16);
    nails += circ(50 + Math.cos(a) * 33, 52 + Math.sin(a) * 32 * 1.05, 1.9);
  }
  return [
    { d: u, s: 2, w: 14, line: true },
    { d: u, s: INK, w: 14, line: true, o: 0.12 },
    { d: u, s: 2, w: 10, line: true },
    { d: nails, f: INK, o: 0.55 },
    { d: "M24 22C14 44 18 72 36 80", s: W, w: 2, line: true, o: 0.5 },
    { d: rect(19, 8, 18, 8, 2) + rect(63, 8, 18, 8, 2), f: 2 },
    { d: star(50, 50, 9, 2.2, 4), f: 0 },
  ];
}

// ——— Spring, Easter and Mother's Day ———

export function daisy(): Prim[] {
  return [
    { d: spin(roundPetal(50, 50, 44, 7.5), 14), f: W, s: "#cfd4da", w: 1 },
    { d: spin(roundPetal(50, 50, 30, 4), 14, 50, 50, 12.8), f: 3, o: 0.5 },
    { d: circ(50, 50, 14), f: 2 },
    { d: dots(50, 50, 9, 10, 1.3) + dots(50, 50, 4.5, 6, 1.1), f: INK, o: 0.25 },
    { d: "M42 44C44 40 48 38 52 39", s: W, w: 1.6, line: true, o: 0.6 },
  ];
}

export function chick(): Prim[] {
  let shell = "M20 66";
  for (let i = 0; i < 6; i++) shell += `L${n1(20 + i * 10 + 5)} ${i % 2 ? 60 : 72}L${n1(20 + (i + 1) * 10)} 66`;
  shell += "C80 88 66 96 50 96C34 96 20 88 20 66Z";
  return [
    { d: ell(50, 58, 25, 22), f: 2 },
    { d: circ(50, 32, 17), f: 2 },
    { d: "M44 15C44 8 50 6 51 12C53 6 58 8 56 15", s: 2, w: 2.4, line: true },
    { d: "M28 56C20 52 18 60 24 64C28 66 32 64 32 60Z", f: 2 },
    { d: "M28 58C24 58 23 62 27 63", s: INK, w: 0.9, line: true, o: 0.3 },
    { d: poly([47, 36, 56, 38, 47, 41]), f: "#f08a24" },
    { d: circ(44, 29, 2.6), f: INK },
    { d: circ(43.2, 28.2, 0.9), f: W },
    { d: ell(40, 36, 3.4, 2), f: "#ff8fa3", o: 0.6 },
    { d: shell, f: W, s: "#d9cdbb", w: 1.4 },
    { d: "M28 78L36 80M64 82L72 79", s: "#d9cdbb", w: 1, line: true },
    { d: "M40 22C42 18 46 17 50 18", s: W, w: 1.4, line: true, o: 0.6 },
  ];
}

export function bunny(): Prim[] {
  const FUR = "#f6f1ea";
  const EDGE = "#b9aca0";
  const PINK = "#f6b3c4";
  return [
    { d: rot(ellC(38, 26, 8, 22), -10, 38, 46) + rot(ellC(62, 26, 8, 22), 10, 62, 46), f: FUR, s: EDGE, w: 1.6 },
    { d: rot(ellC(38, 27, 4, 15), -10, 38, 46) + rot(ellC(62, 27, 4, 15), 10, 62, 46), f: PINK },
    { d: ell(50, 80, 24, 17), f: FUR, s: EDGE, w: 1.6 },
    { d: circ(50, 54, 19), f: FUR, s: EDGE, w: 1.6 },
    { d: ell(38, 94, 8, 4) + ell(62, 94, 8, 4), f: FUR, s: EDGE, w: 1.4 },
    { d: circ(43, 52, 2.4) + circ(57, 52, 2.4), f: INK },
    { d: circ(42.3, 51.3, 0.8) + circ(56.3, 51.3, 0.8), f: W },
    { d: poly([47, 58, 53, 58, 50, 61.5]), f: PINK },
    { d: "M50 61.5L50 64M50 64C48 66 46 66 45 65M50 64C52 66 54 66 55 65", s: INK, w: 1, line: true, o: 0.6 },
    { d: "M38 60L28 58M38 62L28 63M62 60L72 58M62 62L72 63", s: EDGE, w: 0.9, line: true },
    { d: ell(38, 60, 3, 1.8) + ell(62, 60, 3, 1.8), f: PINK, o: 0.7 },
    { d: "M42 72L50 76L58 72L58 80L50 76L42 80Z", f: 0 },
    { d: circ(50, 76, 2.2), f: 0 },
  ];
}

export function eggDots(): Prim[] {
  const EGG = "M50 6C24 6 14 50 14 64C14 84 30 96 50 96C70 96 86 84 86 64C86 50 76 6 50 6Z";
  let zig = "M16 52";
  for (let i = 0; i < 7; i++) zig += `L${n1(16 + i * 10 + 5)} ${i % 2 ? 46 : 58}L${n1(16 + (i + 1) * 10)} 52`;
  return [
    { d: EGG, f: 1 },
    { d: rect(14, 44, 72, 16), f: 3 },
    { d: zig, s: 0, w: 2.6, line: true },
    { d: rect(14, 66, 72, 6), f: 0 },
    { d: dots(50, 26, 9, 6, 2.2) + circ(50, 26, 3), f: 2 },
    { d: circ(28, 82, 2.4) + circ(40, 86, 2.4) + circ(52, 87, 2.4) + circ(64, 85, 2.4) + circ(74, 80, 2.4), f: 2 },
    { d: EGG, s: INK, w: 0.8, line: true, o: 0.15 },
    { d: "M30 22C34 14 40 10 46 10C40 16 36 22 34 32Z", f: W, o: 0.45 },
  ];
}

export function bouquet(): Prim[] {
  const rosette = (x: number, y: number, r: number) => circ(x, y, r);
  const swirl = (x: number, y: number, r: number) => `M${pt(x - r * 0.6, y)}C${pt(x - r * 0.6, y - r * 0.7)} ${pt(x + r * 0.6, y - r * 0.7)} ${pt(x + r * 0.5, y)}C${pt(x + r * 0.4, y + r * 0.5)} ${pt(x - r * 0.2, y + r * 0.4)} ${pt(x - r * 0.1, y)}`;
  return [
    { d: petal(30, 50, 26, 8) + rot(petal(70, 50, 26, 8), 30, 70, 50) + rot(petal(30, 50, 26, 8), -40, 30, 50), f: LEAF },
    { d: "M50 52L30 30M50 52L72 32", s: LEAF_DARK, w: 1, line: true, o: 0.5 },
    { d: rosette(36, 36, 13) + rosette(62, 34, 12), f: 0 },
    { d: rosette(49, 24, 12), f: 1 },
    { d: swirl(36, 36, 13) + swirl(62, 34, 12), s: INK, w: 1.1, line: true, o: 0.25 },
    { d: swirl(49, 24, 12), s: INK, w: 1.1, line: true, o: 0.2 },
    { d: spin(roundPetal(24, 52, 7, 3), 5, 24, 52) + spin(roundPetal(76, 50, 7, 3), 5, 76, 50), f: 2 },
    { d: circ(24, 52, 2) + circ(76, 50, 2), f: W },
    { d: "M28 48L50 96L72 48Z", f: 3, s: 1, w: 1.4 },
    { d: "M28 48L42 58L50 96M72 48L58 58L50 96", s: 1, w: 0.9, line: true, o: 0.5 },
    { d: "M50 72C40 62 30 66 36 72C40 76 48 74 50 72ZM50 72C60 62 70 66 64 72C60 76 52 74 50 72Z", f: 0 },
    { d: "M48 73L42 88M52 73L58 88", s: 0, w: 2.4, line: true },
    { d: circ(50, 72, 2.6), f: 0 },
  ];
}

// ——— Father's Day ———

export function tie(): Prim[] {
  const blade = poly([44, 24, 56, 24, 66, 76, 50, 94, 34, 76]);
  let stripes = "";
  for (let i = 0; i < 6; i++) {
    const y = 34 + i * 10;
    const half = 6 + (y - 24) * 0.22;
    stripes += poly([50 - half, y, 50 + half, y - 5, 50 + half, y - 2, 50 - half, y + 3]);
  }
  return [
    { d: "M30 6L50 18L70 6L70 16L50 26L30 16Z", f: W, s: "#c9d1d9", w: 1.4 },
    { d: blade, f: 0 },
    { d: stripes, f: 1 },
    { d: blade, s: INK, w: 0.8, line: true, o: 0.2 },
    { d: poly([42, 12, 58, 12, 56, 26, 44, 26]), f: 0 },
    { d: poly([42, 12, 58, 12, 56, 26, 44, 26]), f: INK, o: 0.15 },
    { d: "M50 28L50 88", s: W, w: 1, line: true, o: 0.3 },
  ];
}

export function mug(): Prim[] {
  return [
    { d: "M40 20C34 14 44 10 40 4M52 20C46 14 56 10 52 4M64 20C58 14 68 10 64 4", s: "#b8c2cc", w: 2.4, line: true, o: 0.8 },
    { d: "M72 40C92 40 92 74 72 74", s: 0, w: 7, line: true },
    { d: "M72 40C92 40 92 74 72 74", s: INK, w: 7, line: true, o: 0.15 },
    { d: "M20 26L76 26L72 88C72 92 68 94 64 94L32 94C28 94 24 92 24 88Z", f: 0 },
    { d: ell(48, 26, 28, 4.5), f: "#6b4426" },
    { d: ell(48, 26, 28, 4.5), s: 1, w: 1.4, line: true },
    { d: "M30 34L32 86", s: W, w: 2.2, line: true, o: 0.35 },
    { d: rect(20, 76, 56, 4), f: 1 },
    { d: star(49, 56, 13, 5.5, 5), f: 3 },
    { d: star(49, 56, 13, 5.5, 5), s: 1, w: 1, line: true, o: 0.6 },
  ];
}

export function mustache(): Prim[] {
  const half = "M50 44C44 36 34 36 26 42C20 47 14 50 8 46C6 44 4 46 6 50C10 58 22 62 32 58C40 55 46 52 50 54";
  const right = xf(half, (x, y) => [100 - x, y]);
  return [
    { d: half + "Z" + right + "Z", f: 1 },
    { d: "M48 44C44 40 36 40 30 44M52 44C56 40 64 40 70 44", s: W, w: 1.3, line: true, o: 0.35 },
    { d: "M20 52C28 54 36 52 44 49M80 52C72 54 64 52 56 49", s: INK, w: 1, line: true, o: 0.3 },
  ];
}

export function wrench(): Prim[] {
  const shaft = poly([44, 30, 56, 30, 56, 80, 44, 80]);
  const head = "M36 14C30 22 32 34 42 38L58 38C68 34 70 22 64 14L60 24L54 26L46 26L40 24Z";
  const ring = ellC(50, 86, 11, 11);
  const hole = ellC(50, 86, 5, 5);
  const g = (d: string) => rot(d, 40, 50, 52);
  return [
    { d: g(shaft + head + ring), f: STEEL },
    { d: g(box(44.5, 44, 11, 26)), f: 2 },
    { d: g("M47 48L53 48M47 54L53 54M47 60L53 60M47 66L53 66"), s: INK, w: 1, line: true, o: 0.35 },
    { d: g(hole), f: W },
    { d: g(hole), s: INK, w: 1, line: true, o: 0.3 },
    { d: g("M46 31L46 43M38 18C36 24 38 30 42 33"), s: W, w: 1.4, line: true, o: 0.6 },
  ];
}

// ——— Graduation ———

export function gradCap(): Prim[] {
  let fringe = "";
  for (let i = 0; i < 7; i++) fringe += `M${n1(76.5 + i)} 72L${n1(76 + i * 1.1)} 84`;
  return [
    { d: "M26 46L26 64C26 74 74 74 74 64L74 46L50 56Z", f: 0 },
    { d: "M26 46L26 64C26 74 74 74 74 64L74 46L50 56Z", f: INK, o: 0.25 },
    { d: poly([50, 16, 94, 35, 50, 54, 6, 35]), f: 0 },
    { d: poly([50, 16, 94, 35, 50, 54, 6, 35]), s: W, w: 1, line: true, o: 0.25 },
    { d: "M50 20L84 35", s: W, w: 1.4, line: true, o: 0.25 },
    { d: "M50 35L80 44L80 66", s: 2, w: 1.8, line: true },
    { d: circ(50, 35, 3.2), f: 2 },
    { d: "M76 64L84 64L85 74L75 74Z", f: 2 },
    { d: fringe, s: 2, w: 1.1, line: true },
    { d: "M30 64C36 68 44 70 50 70", s: W, w: 1.2, line: true, o: 0.25 },
  ];
}

export function diploma(): Prim[] {
  const g = (d: string) => rot(d, -24, 50, 50);
  return [
    { d: g(poly([16, 40, 84, 40, 84, 60, 16, 60])), f: W, s: "#d6c9a8", w: 1.2 },
    { d: g("M22 46L78 46M22 50L70 50M22 54L74 54"), s: "#d6c9a8", w: 0.8, line: true },
    { d: g(ellC(16, 50, 5, 10) + ellC(84, 50, 5, 10)), f: "#efe5cc", s: "#c9b98f", w: 1.2 },
    { d: g(ellC(84, 50, 2, 4)), f: "#c9b98f" },
    { d: g(box(44, 38, 9, 24)), f: 0 },
    { d: g("M48 62C40 74 34 78 30 76L36 84C40 80 46 74 49 64ZM49 62C56 74 62 78 66 76L60 84C56 80 52 74 50 64Z"), f: 0 },
    { d: g(ellC(48.5, 62, 5, 4)), f: 0 },
    { d: g(star(48.5, 62, 6.5, 4.5, 12)), f: 2 },
    { d: g(star(48.5, 62, 3, 1.2, 5)), f: W, o: 0.8 },
  ];
}

// ——— Red, white & blue ———

export function usStar(): Prim[] {
  let bevel = "";
  for (let i = 0; i < 5; i++) {
    const a = ((-90 + i * 72) * Math.PI) / 180;
    bevel += `M50 52L${pt(50 + Math.cos(a) * 44, 52 + Math.sin(a) * 44)}`;
  }
  return [
    { d: star(52, 55, 46, 19, 5), f: INK, o: 0.15 },
    { d: star(50, 52, 46, 19, 5), f: 1 },
    { d: bevel, s: W, w: 0.9, line: true, o: 0.3 },
    { d: star(50, 52, 31, 12.8, 5), f: W },
    { d: star(50, 52, 21, 8.6, 5), f: 0 },
    { d: star(50, 52, 21, 8.6, 5), s: W, w: 0.8, line: true, o: 0.4 },
    { d: circ(50, 52, 2.4), f: W },
  ];
}

export function flag(): Prim[] {
  const top = 14;
  const h = 7.6;
  const x0 = 14;
  const x1 = 92;
  const wave = (x: number) => 4 * Math.sin(((x - x0) / (x1 - x0)) * TAU * 0.8);
  const band = (i: number, xa = x0, xb = x1) =>
    sampled(10, (t) => [xa + (xb - xa) * t, top + i * h + wave(xa + (xb - xa) * t)]) +
    sampled(10, (t) => [xb - (xb - xa) * t, top + (i + 1) * h + wave(xb - (xb - xa) * t)]).replace("M", "L") +
    "Z";
  let red = "";
  let white = "";
  for (let i = 0; i < 7; i++) {
    if (i % 2) white += band(i);
    else red += band(i);
  }
  let canton = "";
  for (let i = 0; i < 4; i++) canton += band(i, x0, 46);
  let stars = "";
  for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
    const x = x0 + 5 + c * 8 + (r % 2) * 3;
    const y = top + 5 + r * 9 + wave(x);
    stars += star(x, y, 2.6, 1.1, 5);
  }
  const outline = sampled(10, (t) => [x0 + (x1 - x0) * t, top + wave(x0 + (x1 - x0) * t)]) + sampled(10, (t) => [x1 - (x1 - x0) * t, top + 7 * h + wave(x1 - (x1 - x0) * t)]).replace("M", "L") + "Z";
  let shade = "";
  for (const sx of [34, 72]) shade += sampled(8, (t) => [sx + Math.cos(t * Math.PI) * 0, top + wave(sx) + t * 7 * h]);
  return [
    { d: rect(9, 6, 3.6, 92, 1.5), f: WOOD },
    { d: circ(10.8, 6, 3.4), f: 2 },
    { d: red, f: 0 },
    { d: white, f: W },
    { d: canton, f: 1 },
    { d: stars, f: W },
    { d: outline, s: INK, w: 0.8, line: true, o: 0.25 },
    { d: shade, s: INK, w: 6, line: true, o: 0.06 },
  ];
}

export function fan(): Prim[] {
  const n = 16;
  let red = "";
  let white = "";
  let blue = "";
  let shade = "";
  for (let i = 0; i < n; i++) {
    const a0 = (i * TAU) / n;
    const a1 = ((i + 1) * TAU) / n;
    red += ringSeg(50, 50, 33, 46, a0, a1, 2);
    white += ringSeg(50, 50, 22, 33, a0, a1, 2);
    blue += ringSeg(50, 50, 12, 22, a0, a1, 2);
    if (i % 2) shade += ringSeg(50, 50, 12, 46, a0, a1, 2);
  }
  return [
    { d: red, f: 0 },
    { d: white, f: W },
    { d: blue, f: 1 },
    { d: shade, f: INK, o: 0.1 },
    { d: circ(50, 50, 46) + circ(50, 50, 33) + circ(50, 50, 22), s: INK, w: 0.7, line: true, o: 0.2 },
    { d: circ(50, 50, 12), f: 1 },
    { d: star(50, 50, 9, 3.7, 5), f: W },
  ];
}

// ——— Summer ———

export function palm(): Prim[] {
  const frond = (deg: number, len: number) => {
    const base = `M50 30C${50 + len * 0.3} ${30 - len * 0.35} ${50 + len * 0.75} ${30 - len * 0.2} ${50 + len} ${30 + len * 0.2}`;
    let leaflets = "";
    for (let i = 1; i <= 7; i++) {
      const t = i / 8;
      const x = 50 + len * t;
      const y = 30 - len * 0.32 * Math.sin(Math.PI * t * 0.9) + len * 0.2 * t * t;
      leaflets += `M${pt(x, y)}L${pt(x + 4, y + 9 - t * 3)}M${pt(x, y)}L${pt(x + 6, y - 6 + t * 3)}`;
    }
    return { base: rot(base, deg, 50, 30), leaflets: rot(leaflets, deg, 50, 30) };
  };
  const fr = [frond(0, 42), frond(150, 40), frond(-35, 34), frond(205, 32), frond(-110, 26), frond(60, 30)];
  let trunkRings = "";
  for (let i = 0; i < 7; i++) {
    const y = 38 + i * 8.5;
    const x = 50 + Math.sin(i * 0.35) * 4;
    trunkRings += `M${pt(x - 5, y)}Q${pt(x, y + 3)} ${pt(x + 5, y)}`;
  }
  return [
    { d: "M14 96C30 86 70 86 86 96Z", f: 2 },
    { d: "M45 96C46 70 44 50 47 30L53 30C54 50 56 70 57 96Z", f: WOOD },
    { d: trunkRings, s: "#5e3b1f", w: 1.3, line: true, o: 0.7 },
    { d: fr.map((f) => f.base).join(""), s: LEAF, w: 6, line: true },
    { d: fr.map((f) => f.leaflets).join(""), s: LEAF, w: 3, line: true },
    { d: fr.map((f) => f.base).join(""), s: LEAF_DARK, w: 1, line: true, o: 0.6 },
    { d: circ(46, 34, 4.5) + circ(54, 35, 4.5) + circ(50, 39, 4.2), f: "#6b4426" },
    { d: circ(45, 33, 1.3) + circ(53, 34, 1.3), f: W, o: 0.4 },
  ];
}

export function iceCream(): Prim[] {
  let grid = "";
  for (let i = 0; i < 5; i++) {
    grid += `M${n1(30 + i * 9)} 58L${n1(48 + i * 3)} 92`;
    grid += `M${n1(70 - i * 9)} 58L${n1(52 - i * 3)} 92`;
  }
  const sprinkles = [[38, 22, 20], [56, 18, -30], [64, 28, 60], [44, 32, -10], [30, 44, 40], [62, 44, -50], [50, 40, 80]] as const;
  const cols = ["#e5484d", "#3d8fe0", "#f2d544", W, "#46b06d", "#e5484d", "#3d8fe0"];
  return [
    { d: "M28 56L72 56L52 96L48 96Z", f: "#e0a55b" },
    { d: grid, s: "#b67a35", w: 1.2, line: true, o: 0.8 },
    { d: circ(50, 46, 20), f: 1 },
    { d: "M30 50C30 60 36 58 37 54C38 62 44 62 45 55C47 64 54 62 55 55C56 62 62 62 63 54C64 58 70 60 70 50Z", f: 1 },
    { d: circ(50, 26, 18), f: 0 },
    { d: "M32 30C32 38 38 36 39 33C40 40 46 40 47 34C49 41 55 40 56 34C57 40 63 40 64 33C65 36 68 38 68 30Z", f: 0 },
    ...sprinkles.map(([x, y, deg], i): Prim => ({ d: rot(rect(x - 3, y - 1, 6, 2), deg, x, y), f: cols[i] })),
    { d: "M52 9C54 4 58 2 62 2", s: "#5e3b1f", w: 1.4, line: true },
    { d: circ(52, 10, 5), f: "#d62839" },
    { d: circ(50.5, 8.5, 1.4), f: W, o: 0.6 },
    { d: "M38 16C40 12 44 10 48 10", s: W, w: 1.6, line: true, o: 0.5 },
  ];
}

export function sunglasses(): Prim[] {
  const lens = (cx: number) => `M${cx - 18} 42C${cx - 18} 34 ${cx + 18} 34 ${cx + 18} 42C${cx + 18} 58 ${cx + 10} 66 ${cx} 66C${cx - 10} 66 ${cx - 18} 58 ${cx - 18} 42Z`;
  return [
    { d: "M10 42L4 36M90 42L96 36", s: 0, w: 3.4, line: true },
    { d: lens(30) + lens(70), f: 1 },
    { d: lens(30) + lens(70), f: INK, o: 0.35 },
    { d: "M18 44L28 40M20 54L40 42M58 44L68 40M60 54L80 42", s: W, w: 2.2, line: true, o: 0.55 },
    { d: lens(30) + lens(70), s: 0, w: 3.4, line: true },
    { d: "M48 42C49 38 51 38 52 42", s: 0, w: 3.4, line: true },
    { d: circ(14, 40, 1.4) + circ(86, 40, 1.4), f: 2 },
  ];
}

export function beachBall(): Prim[] {
  const edge = (b: number) => `M50 8C${n1(50 + b * 1.33)} 22 ${n1(50 + b * 1.33)} 78 50 92`;
  const lune = (a: number, b: number) => edge(a) + `C${n1(50 + b * 1.33)} 78 ${n1(50 + b * 1.33)} 22 50 8Z`;
  const cut = [-42, -26, -9, 9, 26, 42];
  const fills: (number | string)[] = [0, W, 2, W, 1];
  const out: Prim[] = [{ d: circ(50, 50, 42), f: W }];
  for (let i = 0; i < 5; i++) out.push({ d: lune(cut[i], cut[i + 1]), f: fills[i] });
  out.push(
    { d: ell(50, 14, 9, 5), f: W, s: "#c9d1d9", w: 1 },
    { d: circ(50, 50, 42), s: INK, w: 1, line: true, o: 0.25 },
    { d: "M50 92C70 90 88 74 92 52C86 70 70 84 50 86Z", f: INK, o: 0.1 },
    { d: ell(32, 30, 7, 11), f: W, o: 0.45 },
  );
  return out;
}

// ——— Back to School ———

export function pencil(): Prim[] {
  const g = (d: string) => rot(d, -36, 50, 50);
  return [
    { d: g(box(22, 41, 52, 18)), f: 2 },
    { d: g(box(22, 41, 52, 6)), f: W, o: 0.3 },
    { d: g(box(22, 53, 52, 6)), f: INK, o: 0.12 },
    { d: g(poly([74, 41, 90, 50, 74, 59])), f: "#efcf9e" },
    { d: g(poly([84.5, 47, 90, 50, 84.5, 53])), f: INK },
    { d: g(box(12, 41, 10, 18)), f: "#b8bec6" },
    { d: g("M15 41L15 59M18.5 41L18.5 59"), s: INK, w: 0.8, line: true, o: 0.3 },
    { d: g("M4 41L12 41L12 59L4 59C1 59 0 56 0 50C0 44 1 41 4 41Z"), f: "#f28c9b" },
  ];
}

export function notebook(): Prim[] {
  let rings = "";
  let lines = "";
  for (let i = 0; i < 8; i++) rings += ellC(24, 16 + i * 10, 5, 2.6);
  for (let i = 0; i < 4; i++) lines += `M44 ${50 + i * 4}L72 ${50 + i * 4}`;
  return [
    { d: rect(26, 12, 60, 82, 4), f: W, s: "#c9d1d9", w: 1 },
    { d: rect(22, 8, 60, 82, 4), f: 0 },
    { d: rect(22, 8, 8, 82), f: INK, o: 0.15 },
    { d: rect(40, 42, 36, 24, 2), f: W },
    { d: lines, s: "#9cc3e6", w: 0.9, line: true },
    { d: "M46 46L46 62", s: "#e5484d", w: 0.9, line: true },
    { d: rings, s: STEEL, w: 2, line: true },
    { d: star(70, 22, 6, 2.5, 5) + circ(40, 24, 3), f: 2 },
    { d: "M78 12L78 86", s: W, w: 1, line: true, o: 0.3 },
  ];
}

export function apple(): Prim[] {
  return [
    { d: "M50 28C38 18 14 22 14 50C14 76 32 96 44 94C48 93 52 93 56 94C68 96 86 76 86 50C86 22 62 18 50 28Z", f: 1 },
    { d: "M50 28C46 30 44 36 46 40", s: INK, w: 1, line: true, o: 0.2 },
    { d: "M76 44C80 58 74 76 62 88C72 76 76 62 72 48Z", f: INK, o: 0.12 },
    { d: "M50 30C50 22 52 14 56 8", s: "#6b4426", w: 3.2, line: true },
    { d: "M54 18C58 8 72 6 78 10C72 18 62 22 54 18Z", f: LEAF },
    { d: "M56 17C62 13 68 11 74 11", s: LEAF_DARK, w: 1, line: true },
    { d: ell(30, 42, 5, 9), f: W, o: 0.45 },
    { d: circ(32, 58, 2), f: W, o: 0.35 },
  ];
}

export function backpack(): Prim[] {
  return [
    { d: "M38 22C38 8 62 8 62 22", s: 0, w: 4, line: true },
    { d: rect(18, 22, 64, 74, 16), f: 0 },
    { d: rect(18, 22, 64, 74, 16), f: INK, o: 0.08 },
    { d: "M20 46C30 40 70 40 80 46", s: INK, w: 1.2, line: true, o: 0.35 },
    { d: rect(28, 56, 44, 32, 9), f: 1 },
    { d: "M30 64L70 64", s: 2, w: 1.6, line: true },
    { d: rect(46, 61, 8, 6, 1.5), f: 2 },
    { d: rect(28, 32, 8, 20, 3) + rect(64, 32, 8, 20, 3), f: INK, o: 0.18 },
    { d: star(62, 76, 6, 2.5, 5), f: 3 },
    { d: circ(38, 78, 4), f: 2 },
    { d: "M24 32C22 44 22 60 24 74", s: W, w: 2, line: true, o: 0.3 },
  ];
}

export function ruler(): Prim[] {
  const g = (d: string) => rot(d, -30, 50, 50);
  let ticks = "";
  for (let i = 0; i <= 16; i++) {
    const x = 8 + i * 5.25;
    ticks += `M${n1(x)} 40L${n1(x)} ${i % 4 === 0 ? 50 : i % 2 ? 44 : 47}`;
  }
  return [
    { d: g(box(6, 40, 88, 20)), f: 2 },
    { d: g(box(6, 54, 88, 6)), f: INK, o: 0.1 },
    { d: g(ticks), s: INK, w: 1, line: true, o: 0.7 },
    { d: g(ellC(86, 54, 2.2, 2.2)), f: W },
    { d: g("M8 42L92 42"), s: W, w: 1, line: true, o: 0.4 },
  ];
}

// ——— Halloween and harvest ———

export function ghost(): Prim[] {
  const body = "M22 50C22 22 36 8 50 8C64 8 78 22 78 50L78 86C74 92 70 92 66 86C62 92 58 92 54 86C50 92 46 92 42 86C38 92 34 92 30 86C26 92 22 92 22 86Z";
  return [
    { d: "M22 52C12 54 8 62 12 66C16 62 20 62 22 62ZM78 52C88 54 92 62 88 66C84 62 80 62 78 62Z", f: W, s: "#c9cbd6", w: 1.4 },
    { d: body, f: W, s: "#c9cbd6", w: 1.6 },
    { d: "M66 18C72 26 74 40 74 52", s: "#c9cbd6", w: 1.4, line: true, o: 0.5 },
    { d: ell(40, 40, 4.6, 7) + ell(60, 40, 4.6, 7), f: INK },
    { d: circ(41.4, 37, 1.5) + circ(61.4, 37, 1.5), f: W },
    { d: ell(50, 58, 5, 6.5), f: INK },
    { d: ell(33, 50, 4, 2.4) + ell(67, 50, 4, 2.4), f: "#ff8fa3", o: 0.5 },
  ];
}

export function witchHat(): Prim[] {
  return [
    { d: ell(50, 82, 46, 11), f: 1 },
    { d: ell(50, 82, 46, 11), f: INK, o: 0.2 },
    { d: "M28 80C34 60 40 40 46 26C50 16 58 8 70 10C62 14 58 22 60 32C64 50 68 66 72 80Z", f: 1 },
    { d: "M28 80C34 60 40 40 46 26C50 16 58 8 70 10C62 14 58 22 60 32C64 50 68 66 72 80Z", s: 0, w: 1, line: true, o: 0.45 },
    { d: "M30 72C44 76 58 76 71 72L72 80C58 84 42 84 28 80Z", f: 0 },
    { d: rect(44, 70, 12, 11, 1.5), f: 2 },
    { d: rect(47, 73, 6, 5), f: 0 },
    { d: star(52, 44, 4, 1.6, 5) + star(46, 58, 3, 1.2, 5) + circ(56, 30, 1.2), f: 2 },
    { d: "M40 70C42 56 46 42 50 32", s: W, w: 1.4, line: true, o: 0.2 },
  ];
}

export function candy(): Prim[] {
  const g = (d: string) => rot(d, -22, 50, 50);
  let swirl = "";
  for (const k of [-14, -4, 6, 16]) swirl += `M${50 + k - 6} 36C${50 + k + 4} 42 ${50 + k + 4} 58 ${50 + k - 6} 64`;
  return [
    { d: g("M30 50L8 34L12 50L8 66ZM70 50L92 34L88 50L92 66Z"), f: 0 },
    { d: g("M30 50L8 34L12 50L8 66ZM70 50L92 34L88 50L92 66Z"), f: W, o: 0.25 },
    { d: g("M12 42L28 50M12 58L28 50M88 42L72 50M88 58L72 50"), s: INK, w: 0.8, line: true, o: 0.3 },
    { d: g(ellC(50, 50, 22, 16)), f: 0 },
    { d: g(swirl), s: 2, w: 3.6, line: true },
    { d: g(ellC(50, 50, 22, 16)), s: INK, w: 0.8, line: true, o: 0.2 },
    { d: g("M36 42C40 38 46 36 52 36"), s: W, w: 1.8, line: true, o: 0.6 },
  ];
}

export function wheat(): Prim[] {
  const stalk = (deg: number) => {
    let grains = "";
    let lines = "";
    for (let i = 0; i < 6; i++) {
      const y = 16 + i * 7.5;
      grains += rot(petal(50, y + 8, 10, 4), -28, 50, y + 8) + rot(petal(50, y + 8, 10, 4), 28, 50, y + 8);
      lines += `M50 ${y + 8}L${pt(50 - 3.5, y + 1)}M50 ${y + 8}L${pt(50 + 3.5, y + 1)}`;
    }
    grains += petal(50, 16, 10, 4);
    return { stem: rot("M50 16L50 94", deg, 50, 94), grains: rot(grains, deg, 50, 94), lines: rot(lines + "M50 4L50 -6", deg, 50, 94) };
  };
  const st = [stalk(-18), stalk(0), stalk(18)];
  return [
    { d: st.map((s) => s.stem).join(""), s: "#b5893a", w: 2, line: true },
    { d: st.map((s) => s.grains).join(""), f: 2 },
    { d: st.map((s) => s.lines).join(""), s: "#a3762b", w: 0.8, line: true, o: 0.7 },
    { d: "M42 74C46 70 54 70 58 74L56 80C52 78 48 78 44 80Z", f: 0 },
    { d: "M46 78L40 90M54 78L60 90", s: 0, w: 2.2, line: true },
  ];
}

export function sunflower(): Prim[] {
  let seeds = "";
  for (let i = 0; i < 46; i++) {
    const r = 1.9 * Math.sqrt(i);
    const a = i * 2.39996;
    seeds += circ(50 + Math.cos(a) * r, 50 + Math.sin(a) * r, 1.05);
  }
  return [
    { d: spin(roundPetal(50, 50, 46, 7), 18, 50, 50, 10), f: 2 },
    { d: spin(roundPetal(50, 50, 40, 6.5), 18), f: 2 },
    { d: spin(roundPetal(50, 50, 40, 6.5), 18), f: "#c9721c", o: 0.25 },
    { d: spin("M50 32L50 18", 18), s: "#c9721c", w: 0.8, line: true, o: 0.5 },
    { d: circ(50, 50, 16), f: "#5a3a1e" },
    { d: seeds, f: "#3a2410" },
    { d: circ(50, 50, 16), s: "#3a2410", w: 1.2, line: true, o: 0.6 },
  ];
}

// ——— Sale ———

export function shoppingBag(): Prim[] {
  return [
    { d: "M36 30C36 12 64 12 64 30", s: 1, w: 3.6, line: true },
    { d: poly([18, 28, 82, 28, 88, 94, 12, 94]), f: 0 },
    { d: poly([18, 28, 82, 28, 83, 38, 17, 38]), f: INK, o: 0.15 },
    { d: circ(36, 34, 2.4) + circ(64, 34, 2.4), f: W },
    { d: circ(50, 66, 15), f: 2 },
    { d: "M42 74L58 58", s: 0, w: 2.8, line: true },
    { d: circ(43.5, 59.5, 3) + circ(56.5, 72.5, 3), s: 0, w: 2.4, line: true },
    { d: "M22 40L18 88", s: W, w: 1.6, line: true, o: 0.35 },
  ];
}

export function megaphone(): Prim[] {
  return [
    { d: "M22 40L66 16L66 84L22 60Z", f: 0 },
    { d: "M22 52L66 52L66 84L22 60Z", f: INK, o: 0.12 },
    { d: ell(66, 50, 8, 34), f: 1 },
    { d: ell(66, 50, 4.5, 26), f: INK, o: 0.3 },
    { d: rect(10, 38, 14, 24, 3), f: 0 },
    { d: "M26 60L34 82L42 80L36 62", f: INK, o: 0.75 },
    { d: "M80 34C86 42 86 58 80 66M88 26C98 38 98 62 88 74", s: 2, w: 3, line: true },
    { d: "M28 42L60 26", s: W, w: 1.6, line: true, o: 0.4 },
  ];
}

export function burst(): Prim[] {
  return [
    { d: star(51, 52, 47, 39, 20), f: INK, o: 0.15 },
    { d: star(50, 50, 47, 39, 20), f: 0 },
    { d: circ(50, 50, 33), s: W, w: 1.4, line: true, o: 0.8 },
    { d: circ(50, 50, 30), s: W, w: 0.8, line: true, o: 0.5 },
    { d: "M38 64L62 36", s: W, w: 5, line: true },
    { d: circ(39, 39, 5.5) + circ(61, 61, 5.5), s: W, w: 4, line: true },
    { d: star(50, 50, 47, 39, 20), s: 2, w: 1.2, line: true, o: 0.6 },
  ];
}
