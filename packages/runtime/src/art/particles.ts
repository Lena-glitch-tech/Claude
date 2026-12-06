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
  pumpkins: [
    [
      { d: "M50 28C76 22 94 42 92 62C90 84 70 92 50 89C30 92 10 84 8 62C6 42 24 22 50 28Z", f: 0 },
      { d: "M50 30C38 48 38 74 50 89M50 30C62 48 62 74 50 89M30 30C18 50 22 76 34 88M70 30C82 50 78 76 66 88", s: "rgba(0,0,0,.28)", w: 3, line: true },
      { d: "M45 30C45 20 49 12 58 9L61 15C55 18 54 23 55 30Z", f: "#4c7a2c" },
    ],
  ],
  bats: [
    [
      {
        d: "M50 34L45 22L42 36C34 28 18 22 3 30C11 38 13 50 9 63C18 56 26 58 30 69C35 60 42 60 46 71L50 78L54 71C58 60 65 60 70 69C74 58 82 56 91 63C87 50 89 38 97 30C82 22 66 28 58 36L55 22Z",
        f: 0,
      },
      { d: circ(46, 40, 2.4) + circ(54, 40, 2.4), f: "#ffffff", o: 0.85 },
    ],
  ],
  eggs: [
    [
      { d: "M50 8C72 8 86 46 86 63C86 83 70 94 50 94C30 94 14 83 14 63C14 46 28 8 50 8Z", f: 0 },
      { d: "M15 56L27 48L38 56L50 48L62 56L73 48L85 56", s: "#ffffff", w: 6, line: true, o: 0.8 },
      { d: circ(34, 74, 5) + circ(50, 78, 5) + circ(66, 74, 5) + circ(50, 30, 5), f: "#ffffff", o: 0.7 },
    ],
  ],
  fireworks: [
    [
      { d: "M50 4V30M50 70V96M4 50H30M70 50H96M17 17L35 35M65 65L83 83M83 17L65 35M35 65L17 83", s: 0, w: 6, line: true },
      { d: circ(50, 50, 9), f: "#ffffff" },
    ],
    [{ d: star(50, 50, 48, 12, 8), f: 0 }, { d: circ(50, 50, 7), f: "#ffffff" }],
  ],
};
