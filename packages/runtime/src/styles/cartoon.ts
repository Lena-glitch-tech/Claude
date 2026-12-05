import { vivid } from "@glintfox/core";
import { goofyFace } from "../art/faces";
import { color, darken, makeKit, pathEl, K } from "./base";

const INK = "#1d1d1f";
const FACED = ["chick", "bunny", "ghost"];

/** Funny / Cartoon: punchy colors, thick ink outlines, a hard shadow and googly-eyed faces. */
export default makeKit({
  id: "cartoon",
  css: `.gf-s-cartoon.gf-bd,.gf-s-cartoon.gf-bar,.gf-rb.gf-s-cartoon>div{font-family:'Comic Sans MS','Chalkboard SE','Comic Neue',cursive;font-weight:700;border:3px solid ${INK};box-shadow:4px 4px 0 ${INK}}.gf-s-cartoon.gf-bar{rotate:-1.5deg;border-radius:16px}.gf-s-cartoon.gf-bd{rotate:-4deg}`,
  snowVariant: 0,
  palette: (pal) => pal.map((c) => vivid(c, 0.35)),
  decorate: (id, prims) => (FACED.includes(id) ? prims : [...prims, ...goofyFace(id)]),
  defs: () => "",
  prim(p, pal) {
    const f = color(p.f, pal);
    const s = color(p.s, pal);
    const u = K(p);
    const w = p.w ?? 2 * u;
    if (p.line) {
      if ((p.o ?? 1) < 0.6) return pathEl(p, { stroke: s, w });
      return pathEl({ ...p, c: undefined, st: undefined }, { stroke: INK, w: w + 2.6 * u, opacity: 1 }) + pathEl(p, { stroke: s, w });
    }
    if (!f || (p.o ?? 1) < 0.6) return pathEl(p, { fill: f, stroke: s, w });
    return (
      pathEl({ ...p, c: undefined, st: undefined }, { fill: darken(f, 0.5), extra: ` transform="translate(${2 * u} ${2.5 * u})"`, opacity: 0.35 }) +
      pathEl(p, { fill: f, stroke: INK, w: 2.6 * u })
    );
  },
  canvas(ctx, p, path, pal) {
    const f = color(p.f, pal);
    const s = color(p.s, pal);
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    if (p.line) {
      ctx.strokeStyle = INK;
      ctx.lineWidth = (p.w ?? 2) + 5;
      ctx.stroke(path);
      ctx.strokeStyle = s ?? INK;
      ctx.lineWidth = p.w ?? 2;
      ctx.stroke(path);
      return;
    }
    if (f) {
      ctx.fillStyle = f;
      ctx.fill(path);
      ctx.strokeStyle = INK;
      ctx.lineWidth = 5;
      ctx.stroke(path);
    }
  },
});
