import { canvasPlain, clipped, color, isArea, makeKit, pathEl, K } from "./base";

/** Paper Cut / Craft: each shape is a cut-out layer with its own soft shadow and stitched edges. */
export default makeKit({
  id: "papercut",
  css: `.gf-s-papercut.gf-bd,.gf-s-papercut.gf-bar,.gf-rb.gf-s-papercut>div{border-radius:4px;box-shadow:0 1px 0 rgba(0,0,0,.1),0 4px 8px rgba(0,0,0,.18);outline:1.5px dashed rgba(255,255,255,.75);outline-offset:-5px}`,
  snowVariant: 0,
  defs: (_pal, uid) => `<filter id="${uid}s" x="-15%" y="-15%" width="140%" height="145%"><feDropShadow dx=".6" dy="1.4" stdDeviation=".9" flood-color="#3a2a1a" flood-opacity=".38"/></filter>`,
  prim(p, pal, uid, ctx) {
    const f = color(p.f, pal);
    const s = color(p.s, pal);
    const shadow = p.glow ? "" : ` filter="url(#${uid}s)"`;
    if (p.line || !f) return pathEl(p, { stroke: s, w: (p.w ?? 2) * 1.2, extra: (p.o ?? 1) > 0.6 ? shadow : "" });
    let out = pathEl(p, { fill: f, stroke: s, w: p.w, extra: isArea(p) ? shadow : "" });
    if (isArea(p) && p.d.length > 140) out += clipped(p, ctx, pathEl({ ...p, c: undefined, st: undefined, o: undefined }, { stroke: "#ffffff", w: 2.4 * K(p), extra: ` stroke-dasharray="${2.4 * K(p)} ${2 * K(p)}"`, opacity: 0.7 }));
    return out;
  },
  canvas(ctx, p, path, pal, scale) {
    ctx.shadowColor = "rgba(58,42,26,.35)";
    ctx.shadowBlur = 3 * scale;
    ctx.shadowOffsetY = 2 * scale;
    canvasPlain(ctx, p, path, pal, scale, 1.2);
  },
});
