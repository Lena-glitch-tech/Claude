import { cuteFace } from "../art/faces";
import { canvasPlain, color, darken, lighten, makeKit, pathEl, K } from "./base";

const FACED = ["chick", "bunny", "ghost"];

/** Cute / Kawaii: pastel colors, soft round outlines and a happy face on every ornament. */
export default makeKit({
  id: "kawaii",
  css: `.fe-s-kawaii.fe-bd,.fe-s-kawaii.fe-bar,.fe-rb.fe-s-kawaii>div{font-family:'Arial Rounded MT Bold','Varela Round','Nunito',system-ui,sans-serif;border-radius:999px;box-shadow:inset 0 0 0 2px rgba(255,255,255,.85),0 4px 0 rgba(0,0,0,.08)}.fe-rb.fe-s-kawaii>div{border-radius:0}`,
  snowVariant: 0,
  palette: (pal) => pal.map((c) => lighten(c, 0.32)),
  decorate: (id, prims) => (FACED.includes(id) ? prims : [...prims, ...cuteFace(id)]),
  defs: () => "",
  prim(p, pal) {
    const f = color(p.f, pal);
    const s = color(p.s, pal);
    if (p.line) return pathEl(p, { stroke: s, w: (p.w ?? 2) * 1.15 });
    if (!f) return pathEl(p, { stroke: s, w: p.w });
    const big = (p.o ?? 1) > 0.6 && p.d.length > 60;
    return pathEl(p, { fill: f, stroke: big ? darken(f, 0.3) : s, w: big ? 2.2 * K(p) : p.w });
  },
  canvas(ctx, p, path, pal, scale) {
    canvasPlain(ctx, p, path, pal, scale);
    const f = color(p.f, pal);
    if (f && !p.line) {
      ctx.strokeStyle = darken(f, 0.3);
      ctx.lineWidth = 3.5;
      ctx.lineJoin = "round";
      ctx.stroke(path);
    }
  },
});
