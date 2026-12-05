import { canvasPlain, color, lighten, makeKit, pathEl } from "./base";

/** Watercolor: translucent washes, bleeding edges, darker pigment at the rims and paper grain. */
export default makeKit({
  id: "watercolor",
  css: `.fe-s-watercolor.fe-bd,.fe-s-watercolor.fe-bar,.fe-rb.fe-s-watercolor>div{font-family:Georgia,'Times New Roman',serif;font-style:italic;font-weight:400;background-image:radial-gradient(circle at 18% 30%,rgba(255,255,255,.35),transparent 55%),radial-gradient(circle at 82% 70%,rgba(0,0,0,.1),transparent 50%);box-shadow:0 2px 14px rgba(0,0,0,.08)}.fe-s-watercolor.fe-bar{border-radius:22px 14px 26px 16px}`,
  snowVariant: 0,
  defs: (_pal, uid) =>
    `<filter id="${uid}w" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">` +
    `<feTurbulence type="fractalNoise" baseFrequency=".045" numOctaves="3" seed="5" result="n"/>` +
    `<feDisplacementMap in="SourceGraphic" in2="n" scale="4" xChannelSelector="R" yChannelSelector="G" result="d"/>` +
    `<feMorphology in="d" operator="erode" radius="1" result="e"/><feComposite in="d" in2="e" operator="out" result="edge"/>` +
    `<feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="9" result="g"/>` +
    `<feColorMatrix in="g" type="matrix" values="0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -.8 1.3" result="ga"/>` +
    `<feComposite in="d" in2="ga" operator="in" result="t"/><feMerge><feMergeNode in="t"/><feMergeNode in="edge"/></feMerge></filter>`,
  group: (uid) => ` filter="url(#${uid}w)"`,
  prim(p, pal) {
    const f = color(p.f, pal);
    const s = color(p.s, pal);
    if (p.line || !f) return pathEl(p, { stroke: s, w: (p.w ?? 2) * 0.9, opacity: (p.o ?? 1) * 0.85 });
    return (
      pathEl({ ...p, c: undefined, st: undefined }, { fill: lighten(f, 0.25), extra: ' transform="translate(1.2 .8)"', opacity: (p.o ?? 1) * 0.35 }) +
      pathEl(p, { fill: f, stroke: s, w: p.w, opacity: (p.o ?? 1) * 0.78 })
    );
  },
  canvas(ctx, p, path, pal, scale) {
    ctx.globalAlpha *= 0.75;
    const f = color(p.f, pal);
    if (f && !p.line) {
      ctx.save();
      ctx.translate(3, 2);
      ctx.globalAlpha *= 0.45;
      ctx.fillStyle = lighten(f, 0.25);
      ctx.fill(path);
      ctx.restore();
    }
    canvasPlain(ctx, p, path, pal, scale);
  },
});
