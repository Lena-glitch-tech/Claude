/** Particle sprites. These ship in every style chunk (the canvas needs them before any art chunk arrives). */
import { leaf, snowArrow, snowFern, snowflake, snowPlate, snowStellar } from "./ornate";
import { circ, star, type Prim } from "./prims";
import { shamrock } from "./seasons";

const HEART = "M50 88C20 66 6 48 10 30C14 12 38 8 50 28C62 8 86 12 90 30C94 48 80 66 50 88Z";

export const PARTICLE_PRIMS: Record<string, Prim[][]> = {
  // Classic draws soft dots instead (snowVariant 1); the other styles mix every crystal type.
  snow: [snowflake(), snowStellar(), snowFern(), snowPlate(), snowArrow()],
  confetti: [[{ d: "M28 38h44v24h-44Z", f: 0 }], [{ d: "M20 50C30 30 40 70 50 50C60 30 70 70 80 50", s: 0, w: 12, line: true }], [{ d: circ(50, 50, 22), f: 0 }]],
  leaves: [leaf(), [{ d: "M50 94C50 70 20 64 14 40C30 44 36 30 34 16C46 24 54 24 66 16C64 30 70 44 86 40C80 64 50 70 50 94Z", f: 0 }]],
  petals: [[{ d: "M50 8C78 30 74 76 50 92C26 76 22 30 50 8Z", f: 0 }, { d: "M50 20L50 80", s: 2, w: 2, line: true, o: 0.4 }]],
  hearts: [[{ d: HEART, f: 0 }]],
  sparkles: [[{ d: star(50, 50, 48, 9, 4), f: 0 }], [{ d: star(50, 50, 40, 14, 5), f: 0 }]],
  shamrocks: [shamrock().slice(0, 2)],
  stars: [[{ d: star(50, 52, 46, 19, 5), f: 0 }], [{ d: star(50, 52, 46, 19, 5), f: 1 }], [{ d: star(50, 50, 44, 8, 4), f: 2 }]],
};
