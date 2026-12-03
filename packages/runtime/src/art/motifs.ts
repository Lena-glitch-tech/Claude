/**
 * Original motif library: every shape here was drawn for Festoon from
 * geometric primitives in a 100×100 box. Paint numbers are palette indices
 * (0 primary, 1 secondary, 2 accent, 3 light); strings are fixed colors.
 */
import { circ, ell, line, poly, rect, rotatePath, star, type Prim } from "./prims";

const INK = "#2b2b2b";
const WHITE = "#ffffff";
const BROWN = "#7a4a2a";

function snowflake(): Prim[] {
  let d = "";
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    const ex = 50 + Math.cos(a) * 44;
    const ey = 50 + Math.sin(a) * 44;
    d += `M50 50L${ex.toFixed(1)} ${ey.toFixed(1)}`;
    for (const r of [22, 34]) {
      const bx = 50 + Math.cos(a) * r;
      const by = 50 + Math.sin(a) * r;
      const len = r === 22 ? 12 : 8;
      for (const s of [-1, 1]) {
        const b = a + (s * Math.PI) / 4;
        d += `M${bx.toFixed(1)} ${by.toFixed(1)}L${(bx + Math.cos(b) * len).toFixed(1)} ${(by + Math.sin(b) * len).toFixed(1)}`;
      }
    }
  }
  return [{ d, s: 0, w: 5, line: true }];
}

function petals(n: number, len: number, wid: number): string {
  const base = `M50 50C${50 - wid} ${50 - len * 0.4} ${50 - wid * 0.6} ${50 - len} 50 ${50 - len}C${50 + wid * 0.6} ${50 - len} ${50 + wid} ${50 - len * 0.4} 50 50Z`;
  let d = "";
  for (let i = 0; i < n; i++) d += rotatePath(base, (360 / n) * i);
  return d;
}

function firework(): string {
  let d = "";
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    d += `M${(50 + Math.cos(a) * 14).toFixed(1)} ${(50 + Math.sin(a) * 14).toFixed(1)}L${(50 + Math.cos(a) * 44).toFixed(1)} ${(50 + Math.sin(a) * 44).toFixed(1)}`;
  }
  return d;
}

function web(): string {
  let d = "";
  const rays = 8;
  for (let i = 0; i < rays; i++) {
    const a = (i * Math.PI * 2) / rays;
    d += `M50 50L${(50 + Math.cos(a) * 46).toFixed(1)} ${(50 + Math.sin(a) * 46).toFixed(1)}`;
  }
  for (const r of [14, 26, 38]) {
    for (let i = 0; i < rays; i++) {
      const a1 = (i * Math.PI * 2) / rays;
      const a2 = ((i + 1) * Math.PI * 2) / rays;
      const am = (a1 + a2) / 2;
      d += `M${(50 + Math.cos(a1) * r).toFixed(1)} ${(50 + Math.sin(a1) * r).toFixed(1)}Q${(50 + Math.cos(am) * r * 0.8).toFixed(1)} ${(50 + Math.sin(am) * r * 0.8).toFixed(1)} ${(50 + Math.cos(a2) * r).toFixed(1)} ${(50 + Math.sin(a2) * r).toFixed(1)}`;
    }
  }
  return d;
}

const HEART = "M50 88C20 66 6 48 10 30C14 12 38 8 50 28C62 8 86 12 90 30C94 48 80 66 50 88Z";
const LEAF = "M50 94C22 74 12 42 50 6C88 42 78 74 50 94Z";
const HOLLY_LEAF = "M50 54C42 44 30 38 8 38L16 45L6 51L18 55L10 63C28 66 42 62 50 54Z";

export const MOTIFS: Record<string, Prim[]> = {
  // ——— Christmas / winter ———
  holly: [
    { d: HOLLY_LEAF, f: 1 },
    { d: rotatePath(HOLLY_LEAF.replace(/(\d+(?:\.\d+)?) (\d+(?:\.\d+)?)/g, (_, x, y) => `${100 - Number(x)} ${y}`), 0), f: 1 },
    { d: "M50 54L30 48M50 54L70 48", s: 1, w: 2, line: true, o: 0.6 },
    { d: circ(44, 60, 8) + circ(57, 61, 8) + circ(50, 71, 8), f: 0 },
  ],
  bauble: [
    { d: "M50 22C44 10 56 6 50 2", s: 2, w: 3, line: true },
    { d: rect(41, 18, 18, 10, 2), f: 2 },
    { d: circ(50, 60, 33), f: 0 },
    { d: "M19 54Q50 72 81 54", s: 2, w: 4, line: true },
    { d: ell(38, 46, 7, 10), f: WHITE, o: 0.35 },
  ],
  star: [{ d: star(50, 52, 46, 19, 5), f: 2 }],
  pine: [
    { d: poly([50, 4, 76, 40, 64, 40, 86, 70, 14, 70, 36, 40, 24, 40]), f: 1 },
    { d: rect(44, 70, 12, 20), f: BROWN },
    { d: star(50, 8, 9, 4, 5), f: 2 },
  ],
  snowflake: snowflake(),
  mitten: [
    { d: "M30 74L26 34C24 16 46 10 54 24L58 36L66 28C74 22 84 30 78 40L62 62L64 74Z", f: 0 },
    { d: rect(26, 72, 42, 16, 4), f: 3 },
  ],
  // ——— Halloween / autumn ———
  pumpkin: [
    { d: ell(30, 58, 20, 30) + ell(70, 58, 20, 30), f: 0 },
    { d: ell(50, 58, 22, 32), f: 0 },
    { d: "M36 40Q50 60 36 84M64 40Q50 60 64 84", s: INK, w: 2, line: true, o: 0.25 },
    { d: "M48 28C48 18 52 12 60 10L62 16C56 18 54 22 54 28Z", f: 2 },
  ],
  bat: [{ d: "M50 40C46 34 44 34 42 38C34 30 20 30 6 42C16 44 20 50 22 58C28 52 36 54 40 60C42 54 46 52 50 56C54 52 58 54 60 60C64 54 72 52 78 58C80 50 84 44 94 42C80 30 66 30 58 38C56 34 54 34 50 40Z", f: 1 }],
  web: [{ d: web(), s: 1, w: 2, line: true }],
  moon: [{ d: "M64 8A42 42 0 1 0 92 70A34 34 0 1 1 64 8Z", f: 3 }],
  leaf: [
    { d: LEAF, f: 0 },
    { d: "M50 96L50 22M50 50L34 38M50 64L66 50M50 78L38 68", s: 1, w: 2.5, line: true, o: 0.7 },
  ],
  acorn: [
    { d: "M28 46Q50 104 72 46Z", f: 2 },
    { d: "M22 46C22 26 78 26 78 46Z", f: 1 },
    { d: "M50 30L52 16", s: 1, w: 4, line: true },
  ],
  mushroom: [
    { d: "M10 52C10 20 90 20 90 52Z", f: 0 },
    { d: rect(40, 52, 20, 34, 6), f: 3 },
    { d: circ(32, 38, 5) + circ(58, 32, 6) + circ(72, 44, 4), f: WHITE },
  ],
  // ——— Spring / summer ———
  blossom: [
    { d: petals(5, 42, 20), f: 0 },
    { d: circ(50, 50, 9), f: 2 },
  ],
  tulip: [
    { d: "M50 60L50 96", s: 1, w: 4, line: true },
    { d: "M50 84C40 70 30 70 24 72C30 82 40 86 50 84Z", f: 1 },
    { d: "M30 22L40 34L50 18L60 34L70 22C74 46 64 62 50 62C36 62 26 46 30 22Z", f: 0 },
  ],
  butterfly: [
    { d: ell(32, 36, 20, 16) + ell(68, 36, 20, 16), f: 0 },
    { d: ell(36, 64, 14, 12) + ell(64, 64, 14, 12), f: 2 },
    { d: "M50 28L50 78M50 28L42 14M50 28L58 14", s: INK, w: 3, line: true },
  ],
  sun: [
    { d: star(50, 50, 48, 32, 12), f: 2 },
    { d: circ(50, 50, 28), f: 0 },
  ],
  shell: [
    { d: "M50 88L12 46C14 22 32 12 50 12C68 12 86 22 88 46Z", f: 0 },
    { d: "M50 88L28 20M50 88L50 12M50 88L72 20M50 88L14 40M50 88L86 40", s: 1, w: 2, line: true, o: 0.6 },
  ],
  wave: [{ d: "M4 60C18 40 30 40 40 54C48 66 60 66 66 52C72 38 86 32 96 44", s: 1, w: 7, line: true }],
  // ——— Love / Easter ———
  heart: [{ d: HEART, f: 0 }],
  rose: [
    { d: "M50 70L50 96", s: 1, w: 4, line: true },
    { d: circ(50, 44, 30), f: 0 },
    { d: "M50 44C44 40 46 32 52 32C62 32 64 46 54 52C42 58 32 46 36 34C40 22 58 18 68 28", s: "rgba(0,0,0,.35)", w: 2.5, line: true },
  ],
  envelope: [
    { d: rect(8, 24, 84, 56, 4), f: 3, s: 0, w: 3 },
    { d: "M10 26L50 56L90 26", s: 0, w: 3, line: true },
    { d: "M50 70C40 62 38 56 42 52C45 49 49 50 50 54C51 50 55 49 58 52C62 56 60 62 50 70Z", f: 0 },
  ],
  egg: [
    { d: "M50 6C24 6 14 50 14 64C14 84 30 96 50 96C70 96 86 84 86 64C86 50 76 6 50 6Z", f: 0 },
    { d: line([16, 54, 26, 46, 36, 54, 46, 46, 56, 54, 66, 46, 76, 54, 86, 46]), s: 2, w: 4, line: true },
    { d: circ(36, 72, 4) + circ(50, 76, 4) + circ(64, 72, 4), f: 1 },
  ],
  bunnyEars: [
    { d: ell(34, 46, 13, 40) + ell(66, 46, 13, 40), f: 3, s: 0, w: 3 },
    { d: ell(34, 50, 6, 28) + ell(66, 50, 6, 28), f: 1 },
  ],
  // ——— Lunar New Year / Ramadan / Diwali ———
  lantern: [
    { d: "M50 2L50 14", s: 2, w: 3, line: true },
    { d: rect(36, 12, 28, 8, 2) + rect(36, 76, 28, 8, 2), f: 2 },
    { d: ell(50, 48, 34, 30), f: 0 },
    { d: "M50 20Q34 48 50 76M50 20Q66 48 50 76", s: 2, w: 2, line: true, o: 0.7 },
    { d: "M50 84L50 98M44 98L56 98", s: 2, w: 3, line: true },
  ],
  cloud: [{ d: "M14 66C4 66 4 50 16 50C14 38 30 32 38 42C40 26 62 24 66 40C76 32 92 40 86 54C96 56 94 70 82 68C80 62 72 62 72 70C66 74 58 70 60 62C54 58 46 62 48 70C40 74 30 68 34 60C26 56 18 60 22 68Z", f: 2 }],
  coin: [
    { d: circ(50, 50, 40), f: 1, s: 2, w: 3 },
    { d: rect(40, 40, 20, 20), f: 0 },
  ],
  crescent: [
    { d: "M60 8A42 42 0 1 0 92 66A32 32 0 1 1 60 8Z", f: 1 },
    { d: star(74, 32, 10, 4, 5), f: 1 },
  ],
  diya: [
    { d: "M12 60C20 86 80 86 88 60Z", f: 0 },
    { d: "M50 58C40 48 44 32 50 16C56 32 60 48 50 58Z", f: 2 },
    { d: ell(50, 60, 38, 5), f: 1 },
  ],
  rangoli: [
    { d: petals(8, 46, 14), f: 0 },
    { d: petals(8, 28, 10), f: 2 },
    { d: circ(50, 50, 8), f: 1 },
  ],
  // ——— New Year / sale ———
  firework: [
    { d: firework(), s: 0, w: 4, line: true },
    { d: circ(50, 50, 6), f: 2 },
  ],
  clock: [
    { d: circ(50, 50, 42), f: 3, s: 0, w: 4 },
    { d: "M50 50L50 22M50 50L68 60", s: 0, w: 5, line: true },
  ],
  tag: [
    { d: "M8 50L30 20L92 20L92 80L30 80Z", f: 0 },
    { d: circ(30, 50, 7), f: WHITE },
  ],
  bolt: [{ d: poly([58, 4, 18, 56, 46, 56, 38, 96, 82, 40, 54, 40]), f: 0 }],
  percent: [
    { d: circ(28, 28, 14) + circ(72, 72, 14), s: 0, w: 7, line: true },
    { d: "M80 14L20 86", s: 0, w: 7, line: true },
  ],
  cursor: [{ d: poly([22, 6, 22, 82, 42, 64, 56, 94, 68, 88, 54, 60, 80, 60]), f: 0, s: INK, w: 3 }],
  pixel: [
    { d: rect(14, 14, 22, 22) + rect(64, 14, 22, 22) + rect(39, 39, 22, 22), f: 0 },
    { d: rect(39, 14, 22, 22) + rect(14, 64, 22, 22), f: 1 },
    { d: rect(64, 64, 22, 22) + rect(14, 39, 22, 22), f: 2 },
  ],
  box: [
    { d: rect(12, 30, 76, 58, 3), f: 2 },
    { d: poly([12, 30, 24, 14, 76, 14, 88, 30]), f: 3 },
    { d: "M50 14L50 88", s: 0, w: 6, line: true },
  ],
  balloon: [
    { d: "M50 74C50 84 44 88 50 98", s: INK, w: 1.5, line: true, o: 0.6 },
    { d: "M50 4C26 4 16 24 16 38C16 58 38 72 50 74C62 72 84 58 84 38C84 24 74 4 50 4Z", f: 0 },
    { d: poly([45, 80, 55, 80, 50, 73]), f: 0 },
    { d: ell(36, 26, 6, 10), f: WHITE, o: 0.4 },
  ],
  ribbonBow: [
    { d: "M50 46C34 26 10 28 14 44C18 58 38 54 50 46Z" + "M50 46C66 26 90 28 86 44C82 58 62 54 50 46Z", f: 0 },
    { d: "M46 50L30 92L42 86L48 96L52 52ZM54 50L70 92L58 86L52 96L48 52Z", f: 0, o: 0.9 },
    { d: circ(50, 47, 8), f: 1 },
  ],
  gift: [
    { d: rect(12, 40, 76, 54, 3), f: 0 },
    { d: rect(8, 30, 84, 14, 3), f: 0 },
    { d: rect(44, 30, 12, 64), f: 1 },
    { d: "M50 30C40 10 22 14 30 26C34 30 44 30 50 30C56 30 66 30 70 26C78 14 60 10 50 30Z", f: 1 },
  ],
};

/** Particle shapes (drawn on canvas). */
export const PARTICLE_PRIMS: Record<string, Prim[][]> = {
  snow: [MOTIFS.snowflake, [{ d: circ(50, 50, 40), f: 0 }]],
  confetti: [[{ d: rect(28, 38, 44, 24, 3), f: 0 }], [{ d: "M20 50C30 30 40 70 50 50C60 30 70 70 80 50", s: 0, w: 12, line: true }], [{ d: circ(50, 50, 22), f: 0 }]],
  leaves: [MOTIFS.leaf, [{ d: "M50 94C50 70 20 64 14 40C30 44 36 30 34 16C46 24 54 24 66 16C64 30 70 44 86 40C80 64 50 70 50 94Z", f: 0 }]],
  petals: [[{ d: "M50 8C78 30 74 76 50 92C26 76 22 30 50 8Z", f: 0 }, { d: "M50 20L50 80", s: 2, w: 2, line: true, o: 0.4 }]],
  hearts: [[{ d: HEART, f: 0 }]],
  sparkles: [[{ d: star(50, 50, 48, 9, 4), f: 0 }], [{ d: star(50, 50, 40, 14, 5), f: 0 }]],
};

export const MOTIF_IDS = Object.keys(MOTIFS);
