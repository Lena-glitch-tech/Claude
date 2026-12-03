import { canvasPlain, color, makeKit, pathEl } from "./base";

/** Flat / Modern: clean solid vector shapes. */
export default makeKit({
  id: "flat",
  snowVariant: 0,
  defs: () => "",
  prim(p, pal) {
    const s = color(p.s, pal);
    return pathEl(p, { fill: p.line ? "none" : color(p.f, pal), stroke: s, w: p.w ?? 2 });
  },
  canvas: (ctx, p, path, pal, scale) => canvasPlain(ctx, p, path, pal, scale),
});
