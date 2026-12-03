import { color, lighten, darken, makeKit, metal, pathEl } from "./base";

/** Classy: thin metallic line art, minimal fills, subtle motion. */
export default makeKit({
  id: "classy",
  css: `.fe-s-classy.fe-bd,.fe-rb.fe-s-classy>div,.fe-s-classy.fe-bar{font-family:Georgia,'Times New Roman',serif;font-weight:400;letter-spacing:.08em;text-transform:uppercase;box-shadow:inset 0 0 0 1px currentColor,0 2px 8px rgba(0,0,0,.12)}`,
  snowVariant: 0,
  defs(pal, uid) {
    const m = metal(pal);
    return (
      `<linearGradient id="${uid}g" x1="0" y1="0" x2="1" y2="1">` +
      `<stop offset="0" stop-color="${lighten(m, 0.45)}"/><stop offset=".45" stop-color="${m}"/>` +
      `<stop offset=".75" stop-color="${darken(m, 0.25)}"/><stop offset="1" stop-color="${lighten(m, 0.3)}"/></linearGradient>`
    );
  },
  prim(p, pal, uid) {
    const stroke = `url(#${uid}g)`;
    const extra = ' vector-effect="non-scaling-stroke"';
    if (p.glow) return pathEl(p, { fill: metal(pal), opacity: 0.9 });
    // Fixed colors (wires, white highlights) become hairlines in the metal tone.
    const w = p.line ? Math.min(1.4, Math.max(0.8, (p.w ?? 2) * 0.35)) : 1.25;
    if (p.tex) return pathEl(p, { stroke, w: 1.2, extra, opacity: 0.9 });
    return pathEl(p, { stroke, w, extra, opacity: typeof p.f === "string" || typeof p.s === "string" ? 0.5 : p.o });
  },
  canvas(ctx, p, path, pal, scale) {
    const m = metal(pal);
    const g = ctx.createLinearGradient(0, 0, 100, 100);
    g.addColorStop(0, lighten(m, 0.45));
    g.addColorStop(0.5, m);
    g.addColorStop(1, darken(m, 0.2));
    ctx.strokeStyle = color(p.s, pal) === "#ffffff" ? "#ffffff" : g;
    ctx.lineWidth = 1.6 / scale;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(path);
  },
});
