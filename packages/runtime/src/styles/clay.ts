import { canvasPlain, color, darken, isArea, lighten, makeKit, pathEl } from "./base";

/** 3D / Clay: soft matte shapes with a puffy bevel, a glossy rim light and a soft shadow underneath. */
export default makeKit({
  id: "clay",
  css: `.gf-s-clay.gf-bd,.gf-s-clay.gf-bar,.gf-rb.gf-s-clay>div{border-radius:16px;box-shadow:inset 0 -4px 0 rgba(0,0,0,.16),inset 0 3px 0 rgba(255,255,255,.35),0 6px 14px rgba(0,0,0,.18);font-family:'Arial Rounded MT Bold','Nunito',system-ui,sans-serif}.gf-rb.gf-s-clay>div{border-radius:0}`,
  snowVariant: 0,
  palette: (pal) => pal.map((c) => lighten(c, 0.1)),
  defs: (_pal, uid) =>
    `<filter id="${uid}c" x="-12%" y="-12%" width="124%" height="134%" color-interpolation-filters="sRGB">` +
    `<feGaussianBlur in="SourceAlpha" stdDeviation="2" result="b"/>` +
    `<feDiffuseLighting in="b" surfaceScale="3" diffuseConstant="1.1" lighting-color="#ffffff" result="dl"><feDistantLight azimuth="235" elevation="58"/></feDiffuseLighting>` +
    `<feComposite in="SourceGraphic" in2="dl" operator="arithmetic" k1="1" result="m"/>` +
    `<feSpecularLighting in="b" surfaceScale="3" specularConstant=".55" specularExponent="16" lighting-color="#ffffff" result="sp"><feDistantLight azimuth="235" elevation="50"/></feSpecularLighting>` +
    `<feComposite in="sp" in2="SourceAlpha" operator="in" result="hs"/><feComposite in="m" in2="SourceAlpha" operator="in" result="body"/>` +
    `<feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="sb"/><feOffset in="sb" dy="1.8" result="so"/>` +
    `<feComponentTransfer in="so" result="sh"><feFuncA type="linear" slope=".28"/></feComponentTransfer>` +
    `<feMerge><feMergeNode in="sh"/><feMergeNode in="body"/><feMergeNode in="hs"/></feMerge></filter>`,
  prim(p, pal, uid) {
    const f = color(p.f, pal);
    const s = color(p.s, pal);
    const puffy = ` filter="url(#${uid}c)"`;
    if (p.line) return pathEl(p, { stroke: s, w: (p.w ?? 2) * 1.35, extra: (p.o ?? 1) > 0.6 && !p.glow ? puffy : "" });
    return pathEl(p, { fill: f, stroke: s, w: p.w, extra: isArea(p) && !p.glow ? puffy : "" });
  },
  canvas(ctx, p, path, pal, scale) {
    const f = color(p.f, pal);
    ctx.shadowColor = "rgba(0,0,0,.2)";
    ctx.shadowBlur = 3 * scale;
    ctx.shadowOffsetY = 2 * scale;
    if (f && !p.line) {
      const g = ctx.createRadialGradient(38, 32, 4, 50, 50, 60);
      g.addColorStop(0, lighten(f, 0.35));
      g.addColorStop(0.55, f);
      g.addColorStop(1, darken(f, 0.2));
      ctx.fillStyle = g;
      ctx.fill(path);
      return;
    }
    canvasPlain(ctx, p, path, pal, scale, 1.35);
  },
});
