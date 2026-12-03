import { canvasPlain, color, darken, makeKit, pathEl, vintage } from "./base";

/** Retro: muted vintage palette, offset print shadow and film grain. */
export default makeKit({
  id: "retro",
  css: `.fe-s-retro.fe-bd,.fe-s-retro.fe-bar,.fe-rb.fe-s-retro>div{box-shadow:4px 4px 0 rgba(60,40,20,.45);border-radius:4px;letter-spacing:.06em}`,
  snowVariant: 0,
  palette: (pal) => pal.map(vintage),
  defs: (_pal, uid) =>
    `<filter id="${uid}n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" stitchTiles="stitch" result="t"/>` +
    `<feColorMatrix in="t" type="matrix" values="0 0 0 0 .2 0 0 0 0 .15 0 0 0 0 .1 0 0 0 -1.6 1" result="g"/>` +
    `<feComposite in="g" in2="SourceGraphic" operator="in" result="gm"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="gm"/></feMerge></filter>`,
  prim(p, pal, uid) {
    const f = color(p.f, pal);
    const s = color(p.s, pal);
    if (p.line) return pathEl(p, { stroke: s ? vintage(s) : s, w: p.w ?? 2 });
    const grain = p.glow ? "" : ` filter="url(#${uid}n)"`;
    let out = "";
    if (f) out += pathEl({ ...p, c: undefined }, { fill: darken(vintage(f), 0.55), opacity: 0.35, extra: ` transform="translate(2.5 2.5)"` });
    out += pathEl(p, { fill: f ? vintage(f) : "none", stroke: s ? vintage(s) : f ? darken(vintage(f), 0.4) : undefined, w: 1.2, extra: grain });
    return out;
  },
  canvas(ctx, p, path, pal, scale) {
    const f = color(p.f, pal);
    if (f && !p.line) {
      ctx.save();
      ctx.translate(5, 5);
      ctx.globalAlpha *= 0.35;
      ctx.fillStyle = darken(vintage(f), 0.55);
      ctx.fill(path);
      ctx.restore();
    }
    canvasPlain(ctx, { ...p, f: f && vintage(f), s: color(p.s, pal) && vintage(color(p.s, pal)!) }, path, pal, scale);
  },
});
