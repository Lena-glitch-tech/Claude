/**
 * Faces for the Kawaii and Cartoon styles: where each motif's face goes
 * ([cx, cy, half-width] in its 100×100 box) and how to draw one. Motifs that
 * are not listed (webs, fireworks, flags…) or already have a face stay as they are.
 */
import { circ, ell, type Prim } from "./prims";

const F: Record<string, [number, number, number]> = {
  holly: [50, 42, 16], bauble: [50, 64, 24], star: [50, 55, 20], snowflake: [50, 50, 13], snowStellar: [50, 50, 11],
  snowFern: [50, 50, 9], snowPlate: [50, 50, 15], snowArrow: [50, 50, 11], pine: [50, 62, 18], poinsettia: [50, 50, 12],
  bell: [50, 58, 22], pinecone: [50, 50, 18], pumpkin: [50, 60, 24], bat: [50, 50, 12], moon: [42, 52, 18],
  leaf: [50, 50, 16], blossom: [50, 50, 11], heart: [50, 46, 24], rose: [50, 46, 14], lantern: [50, 48, 18],
  diya: [50, 74, 14], gift: [50, 70, 20], crescent: [28, 50, 13], frostBauble: [50, 62, 22], stocking: [47, 50, 16],
  stockingKnit: [47, 50, 16], stockingDots: [47, 50, 16], mitten: [44, 50, 18], acorn: [50, 64, 16], mushroom: [50, 42, 18],
  tulip: [50, 42, 15], sun: [50, 50, 22], shell: [50, 56, 20], envelope: [50, 48, 18], egg: [50, 64, 24],
  cloud: [50, 56, 20], coin: [50, 50, 22], tag: [60, 50, 16], box: [50, 62, 20], balloon: [50, 40, 24],
  sparkle: [44, 54, 11], dreidel: [35, 52, 12], gelt: [50, 50, 20], shamrock: [50, 38, 13], potOfGold: [50, 72, 20],
  daisy: [50, 50, 11], eggDots: [50, 78, 18], tie: [50, 60, 11], mug: [48, 52, 18], gradCap: [50, 60, 14],
  usStar: [50, 54, 15], fan: [50, 50, 10], iceCream: [50, 28, 15], beachBall: [50, 54, 20], notebook: [58, 26, 12],
  apple: [50, 60, 22], backpack: [50, 38, 16], candy: [50, 50, 11], sunflower: [50, 50, 12], shoppingBag: [50, 48, 15],
};

const INK = "#2b2b2b";
const W = "#ffffff";

/** A small stable hash so the same motif always gets the same expression. */
const hash = (s: string) => {
  let h = 7;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
};

/** Kawaii: dot eyes with a shine, rosy cheeks and a tiny smile. */
export function cuteFace(id: string): Prim[] {
  const f = F[id];
  if (!f) return [];
  const [x, y, s] = f;
  const mouth = hash(id) % 2
    ? `M${x - s * 0.16} ${y + s * 0.16}Q${x - s * 0.08} ${y + s * 0.3} ${x} ${y + s * 0.18}Q${x + s * 0.08} ${y + s * 0.3} ${x + s * 0.16} ${y + s * 0.16}`
    : `M${x - s * 0.15} ${y + s * 0.16}Q${x} ${y + s * 0.34} ${x + s * 0.15} ${y + s * 0.16}`;
  return [
    { d: ell(x - s * 0.66, y + s * 0.2, s * 0.17, s * 0.1) + ell(x + s * 0.66, y + s * 0.2, s * 0.17, s * 0.1), f: "#ff7f9e", o: 0.55 },
    { d: ell(x - s * 0.42, y - s * 0.04, s * 0.11, s * 0.14) + ell(x + s * 0.42, y - s * 0.04, s * 0.11, s * 0.14), f: INK },
    { d: circ(x - s * 0.45, y - s * 0.09, s * 0.045) + circ(x + s * 0.39, y - s * 0.09, s * 0.045), f: W },
    { d: mouth, s: INK, w: Math.max(0.8, s * 0.07), line: true },
  ];
}

/** Cartoon: googly eyes, raised brows and a big expression that varies per motif. */
export function goofyFace(id: string): Prim[] {
  const f = F[id];
  if (!f) return [];
  const [x, y, s] = f;
  const h = hash(id);
  const look = [[-1, 1], [1, 1], [-1, -0.4], [0.6, 0.8]][h % 4];
  const ex = s * 0.34;
  const ey = y - s * 0.14;
  const er = s * 0.27;
  const pr = s * 0.13;
  const px = look[0] * er * 0.42;
  const py = look[1] * er * 0.42;
  const out: Prim[] = [
    { d: circ(x - ex, ey, er) + circ(x + ex, ey, er * 1.12), f: W, s: INK, w: Math.max(0.8, s * 0.06) },
    { d: circ(x - ex + px, ey + py, pr) + circ(x + ex + px, ey + py, pr * 1.1), f: INK },
    { d: `M${x - ex - er * 0.8} ${ey - er * 1.35}Q${x - ex} ${ey - er * 1.9} ${x - ex + er * 0.7} ${ey - er * 1.4}M${x + ex - er * 0.6} ${ey - er * 1.6}Q${x + ex + er * 0.2} ${ey - er * 2.1} ${x + ex + er * 0.9} ${ey - er * 1.5}`, s: INK, w: Math.max(0.8, s * 0.07), line: true },
  ];
  const my = y + s * 0.3;
  switch (h % 3) {
    case 0: // big open grin with tongue
      out.push({ d: `M${x - s * 0.42} ${my}Q${x} ${my + s * 0.7} ${x + s * 0.42} ${my}Z`, f: INK });
      out.push({ d: `M${x - s * 0.16} ${my + s * 0.3}Q${x} ${my + s * 0.14} ${x + s * 0.18} ${my + s * 0.3}Q${x} ${my + s * 0.46} ${x - s * 0.16} ${my + s * 0.3}Z`, f: "#ff6f8a" });
      break;
    case 1: // surprised "oh!"
      out.push({ d: ell(x, my + s * 0.14, s * 0.15, s * 0.2), f: INK });
      break;
    default: // toothy grin
      out.push({ d: `M${x - s * 0.4} ${my}Q${x} ${my + s * 0.5} ${x + s * 0.4} ${my}Z`, f: W, s: INK, w: Math.max(0.8, s * 0.06) });
      out.push({ d: `M${x} ${my}L${x} ${my + s * 0.24}M${x - s * 0.36} ${my + s * 0.06}Q${x} ${my + s * 0.16} ${x + s * 0.36} ${my + s * 0.06}`, s: INK, w: Math.max(0.6, s * 0.04), line: true });
  }
  return out;
}
