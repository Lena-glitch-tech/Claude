import { canvasPlain, color, darken, isArea, makeKit, pathEl, vintage, K } from "./base";

/** Retro: faded ’50s–’80s inks, halftone dots, an offset print shadow and film grain. */
export default makeKit({
  id: "retro",
  css: `.gf-s-retro.gf-bd,.gf-s-retro.gf-bar,.gf-rb.gf-s-retro>div{font-family:'Cooper Black','Cooper Std','Rockwell','Bookman Old Style',Georgia,serif;font-weight:700;box-shadow:4px 4px 0 rgba(60,40,20,.45);border-radius:4px;letter-spacing:.04em;background-image:radial-gradient(rgba(0,0,0,.12) 1px,transparent 1.2px);background-size:5px 5px}.gf-s-retro.gf-bar{border-radius:999px}`,
  snowVariant: 0,
  palette: (pal) => pal.map(vintage),
  defs: (_pal, uid) =>
    `<filter id="${uid}n" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="1" stitchTiles="stitch" result="t"/>` +
    `<feColorMatrix in="t" type="matrix" values="0 0 0 0 .2 0 0 0 0 .15 0 0 0 0 .1 0 0 0 -1.6 1" result="g"/>` +
    `<feComposite in="g" in2="SourceGraphic" operator="in" result="gm"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="gm"/></feMerge></filter>` +
    `<pattern id="${uid}h" width="3.4" height="3.4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="1.7" cy="1.7" r=".8" fill="#3c2814" fill-opacity=".28"/></pattern>`,
  group: (uid) => ` filter="url(#${uid}n)"`,
  prim(p, pal, uid) {
    const f = color(p.f, pal);
    const s = color(p.s, pal);
    if (p.line) return pathEl(p, { stroke: s ? vintage(s) : s, w: p.w ?? 2 });
    let out = "";
    if (f && isArea(p)) out += pathEl({ ...p, c: undefined, st: undefined }, { fill: darken(vintage(f), 0.55), opacity: 0.35, extra: ` transform="translate(2.5 2.5)"` });
    out += pathEl(p, { fill: f ? vintage(f) : "none", stroke: s ? vintage(s) : f ? darken(vintage(f), 0.4) : undefined, w: 1.2 * K(p) });
    if (f && isArea(p)) out += pathEl({ ...p, c: undefined, st: undefined }, { fill: `url(#${uid}h)` });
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
