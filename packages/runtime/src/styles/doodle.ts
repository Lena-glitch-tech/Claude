import { canvasPlain, color, darken, makeKit, pathEl, K } from "./base";

const ink = (pal: string[]) => darken(pal[0], 0.72);

/** Doodle: hand-drawn feel — offset fills, inky wobbly outlines. */
export default makeKit({
  id: "doodle",
  css: `.gf-s-doodle.gf-bd,.gf-s-doodle.gf-bar{border:2px solid currentColor;border-radius:14px 10px 16px 9px;rotate:-2deg;box-shadow:3px 3px 0 rgba(0,0,0,.25)}.gf-s-doodle.gf-bar{rotate:-1deg}`,
  snowVariant: 0,
  defs: (_pal, uid) =>
    `<filter id="${uid}w" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency=".04" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="3"/></filter>`,
  prim(p, pal, uid) {
    const f = color(p.f, pal);
    const s = color(p.s, pal);
    const wob = p.glow ? "" : ` filter="url(#${uid}w)"`;
    if (p.line) return pathEl(p, { stroke: s, w: (p.w ?? 2) * 1.1, extra: wob });
    let out = "";
    if (f) out += pathEl(p, { fill: f, opacity: (p.o ?? 1) * 0.92, extra: ` transform="translate(${1.5 * K(p)} ${1.5 * K(p)})"` });
    out += pathEl({ ...p, c: p.glow ? p.c : undefined }, { stroke: s ?? ink(pal), w: Math.max(1.6 * K(p), (p.w ?? 2.4 * K(p)) * 0.9), extra: wob });
    return out;
  },
  canvas(ctx, p, path, pal, scale) {
    const f = color(p.f, pal);
    if (p.line) return canvasPlain(ctx, p, path, pal, scale, 1.1);
    if (f) {
      ctx.save();
      ctx.translate(3, 3);
      ctx.fillStyle = f;
      ctx.fill(path);
      ctx.restore();
    }
    ctx.strokeStyle = color(p.s, pal) ?? ink(pal);
    ctx.lineWidth = Math.max(2.2 / scale, 4);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(path);
    ctx.translate(0.8, -0.6);
    ctx.globalAlpha *= 0.5;
    ctx.stroke(path);
  },
});
