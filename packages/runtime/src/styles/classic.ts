import { canvasPlain, color, darken, lighten, makeKit, pathEl } from "./base";

/** Classic / Traditional: greeting-card richness: shaded ornaments, soft shadows, glowing bulbs, real pine and bokeh. */
export default makeKit({
  id: "classic",
  css: `.fe-s-classic.fe-bd,.fe-s-classic.fe-bar,.fe-rb.fe-s-classic>div{background-image:linear-gradient(180deg,rgba(255,255,255,.28),rgba(0,0,0,.12));font-family:Georgia,'Times New Roman',serif;letter-spacing:.03em;box-shadow:inset 0 0 0 1px rgba(255,255,255,.35),0 4px 12px rgba(0,0,0,.2)}`,
  snowVariant: 1,
  textured: true,
  defs(pal, uid, { textures }) {
    let d =
      `<filter id="${uid}s" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="1.5" stdDeviation="1.4" flood-opacity=".35"/></filter>` +
      `<filter id="${uid}b" x="-150%" y="-150%" width="400%" height="400%"><feGaussianBlur stdDeviation="4"/></filter>`;
    pal.forEach((c, i) => {
      d += `<radialGradient id="${uid}r${i}" cx="35%" cy="30%" r="80%"><stop offset="0" stop-color="${lighten(c, 0.55)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${darken(c, 0.45)}"/></radialGradient>`;
    });
    if (textures.bokeh) {
      d += `<pattern id="${uid}k" patternUnits="userSpaceOnUse" width="384" height="96"><image href="${textures.bokeh}" width="384" height="96" preserveAspectRatio="none"/></pattern>`;
    }
    if (textures.pine) {
      d += `<pattern id="${uid}p" patternUnits="userSpaceOnUse" width="96" height="48"><image href="${textures.pine}" width="96" height="48" preserveAspectRatio="xMidYMid slice"/></pattern>`;
    }
    return d;
  },
  prim(p, pal, uid, { textures }) {
    const s = color(p.s, pal);
    if (p.tex === "bokeh") return pathEl(p, { fill: `url(#${uid}k)`, opacity: 0.6 });
    if (p.tex === "pine") {
      return textures.pine ? pathEl(p, { stroke: `url(#${uid}p)`, w: (p.w ?? 8) * 1.6, extra: ` filter="url(#${uid}s)"` }) : pathEl(p, { stroke: s ? darken(s, 0.2) : s, w: p.w });
    }
    if (p.line) return pathEl(p, { stroke: s, w: p.w ?? 2, extra: ` filter="url(#${uid}s)"` });
    const fill = typeof p.f === "number" ? `url(#${uid}r${p.f % pal.length})` : color(p.f, pal);
    if (p.glow) {
      const c = color(p.f, pal)!;
      return `<g${p.c ? ` class="${p.c}"` : ""}${p.st ? ` style="${p.st}"` : ""}>` + pathEl({ ...p, c: undefined, st: undefined }, { fill: lighten(c, 0.3), opacity: 0.75, extra: ` filter="url(#${uid}b)"` }) + pathEl({ ...p, c: undefined, st: undefined }, { fill }) + "</g>";
    }
    return pathEl(p, { fill, stroke: s, w: p.w ?? 1, extra: ` filter="url(#${uid}s)"` });
  },
  canvas(ctx, p, path, pal, scale) {
    const f = color(p.f, pal);
    ctx.shadowColor = "rgba(0,0,0,.28)";
    ctx.shadowBlur = 4 * scale;
    ctx.shadowOffsetY = 1.5 * scale;
    if (f && !p.line) {
      const g = ctx.createRadialGradient(36, 30, 2, 50, 50, 62);
      g.addColorStop(0, lighten(f, 0.55));
      g.addColorStop(0.5, f);
      g.addColorStop(1, darken(f, 0.4));
      ctx.fillStyle = g;
      ctx.fill(path);
      return;
    }
    canvasPlain(ctx, p, path, pal, scale);
  },
});
