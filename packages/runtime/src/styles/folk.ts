import { canvasPlain, clipped, color, isArea, makeKit, pathEl, K } from "./base";

/** Folk / Scandinavian: flat cosy shapes with running stitches and a sprinkle of folk dots. */
export default makeKit({
  id: "folk",
  css: `.fe-s-folk.fe-bd,.fe-s-folk.fe-bar,.fe-rb.fe-s-folk>div{border-radius:6px;outline:1.5px dashed rgba(255,255,255,.85);outline-offset:-4px;font-family:Georgia,'Times New Roman',serif;letter-spacing:.05em;box-shadow:0 3px 10px rgba(0,0,0,.12)}`,
  snowVariant: 0,
  defs: (_pal, uid) =>
    `<pattern id="${uid}d" width="9" height="9" patternUnits="userSpaceOnUse"><circle cx="2.2" cy="2.2" r=".9" fill="#fff"/><circle cx="6.7" cy="6.7" r=".9" fill="#fff"/>` +
    `<path d="M6.7 1.2l.5 1-.5 1-.5-1z" fill="#fff"/></pattern>`,
  prim(p, pal, uid, ctx) {
    const f = color(p.f, pal);
    const s = color(p.s, pal);
    if (p.line || !f) return pathEl(p, { stroke: s, w: p.w ?? 2 });
    let out = pathEl(p, { fill: f, stroke: s, w: p.w });
    if (isArea(p) && f.toLowerCase() !== "#ffffff") {
      const inner = { ...p, c: undefined, st: undefined, o: undefined };
      out += clipped(p, ctx, pathEl(inner, { stroke: "#ffffff", w: 2.6 * K(p), extra: ` stroke-dasharray="${3 * K(p)} ${2.4 * K(p)}"`, opacity: 0.85 }) + (p.d.length > 200 ? pathEl(inner, { fill: `url(#${uid}d)`, opacity: 0.35 }) : ""));
    }
    return out;
  },
  canvas(ctx, p, path, pal, scale) {
    canvasPlain(ctx, p, path, pal, scale);
    const f = color(p.f, pal);
    if (f && !p.line && (p.o ?? 1) > 0.6) {
      ctx.save();
      ctx.clip(path);
      ctx.setLineDash([6, 5]);
      ctx.strokeStyle = "rgba(255,255,255,.85)";
      ctx.lineWidth = 5;
      ctx.stroke(path);
      ctx.restore();
    }
  },
});
