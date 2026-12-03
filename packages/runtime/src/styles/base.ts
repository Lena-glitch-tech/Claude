import { contrast, darken, lighten, vintage, type Style } from "@festoon/core";
import { corner, frame, header, heroFrame } from "../art/pieces";
import { MOTIFS, PARTICLE_PRIMS } from "../art/motifs";
import type { Paint, Prim } from "../art/prims";
import { mountCorners } from "../elements/corners";
import { mountHeader } from "../elements/header";
import { mountHero } from "../elements/hero";
import type { StyleKit, SvgOpts } from "./types";

let uidSeq = 0;

export function color(p: Paint | undefined, pal: string[]): string | undefined {
  if (p === undefined) return undefined;
  return typeof p === "number" ? pal[p % pal.length] : p;
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
const attr = (name: string, v: string | number | undefined) => (v === undefined || v === "" ? "" : ` ${name}="${typeof v === "string" ? esc(v) : v}"`);

export interface Treatment {
  id: Style;
  /** CSS for .fe-s-<id> ribbons/badges/bar. */
  css?: string;
  /** Renders texture-only primitives (e.g. the bokeh backdrop); others skip them. */
  textured?: boolean;
  snowVariant: number;
  /** Map a palette before use (Retro mutes colors). */
  palette?(pal: string[]): string[];
  defs(pal: string[], uid: string, ctx: { textures: Record<string, string> }): string;
  /** SVG markup for one primitive. Filters belong on non-glowing prims only (keeps twinkle cheap). */
  prim(p: Prim, pal: string[], uid: string, ctx: { textures: Record<string, string> }): string;
  canvas(ctx: CanvasRenderingContext2D, p: Prim, path: Path2D, pal: string[], scale: number): void;
}

/** A plain <path> with shared attributes; helpers for treatments. */
export function pathEl(p: Prim, a: { fill?: string; stroke?: string; w?: number; extra?: string; opacity?: number }): string {
  return (
    `<path d="${p.d}"` +
    attr("fill", a.fill ?? "none") +
    attr("stroke", a.stroke) +
    attr("stroke-width", a.stroke ? a.w : undefined) +
    (a.stroke ? ' stroke-linecap="round" stroke-linejoin="round"' : "") +
    attr("opacity", a.opacity ?? p.o) +
    attr("class", p.c) +
    attr("style", p.st) +
    (a.extra ?? "") +
    "/>"
  );
}

export function makeKit(t: Treatment): StyleKit {
  const kit: StyleKit = {
    id: t.id,
    snowVariant: t.snowVariant,
    textures: {},
    css: t.css ?? "",
    mount: { header: mountHeader, corners: mountCorners, hero: mountHero },
    svg(prims: Prim[], palette: string[], o: SvgOpts) {
      const pal = t.palette ? t.palette(palette) : palette;
      const uid = `fe${(++uidSeq).toString(36)}`;
      const ctx = { textures: kit.textures };
      let body = "";
      for (const p of prims) {
        if (p.tex && p.f === undefined && p.s === undefined && !(t.textured && kit.textures[p.tex])) continue;
        body += t.prim(p, pal, uid, ctx);
      }
      return (
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o.vb ?? `0 0 ${o.w} ${o.h}`}" width="${o.w}" height="${o.h}"` +
        ` aria-hidden="true" focusable="false" overflow="visible"${attr("class", o.cls)}>` +
        `<defs>${t.defs(pal, uid, ctx)}</defs>${body}</svg>`
      );
    },
    paint(ctx, prims, palette, scale) {
      const pal = t.palette ? t.palette(palette) : palette;
      for (const p of prims) {
        ctx.save();
        ctx.globalAlpha *= p.o ?? 1;
        t.canvas(ctx, p, new Path2D(p.d), pal, scale);
        ctx.restore();
      }
    },
    motif: (id) => MOTIFS[id] ?? MOTIFS.star,
    particle: (shape) => PARTICLE_PRIMS[shape] ?? PARTICLE_PRIMS.snow,
    header,
    corner,
    frame,
    heroFrame,
  };
  return kit;
}

/** Simple canvas fill/stroke used by several treatments. */
export function canvasPlain(ctx: CanvasRenderingContext2D, p: Prim, path: Path2D, pal: string[], scale: number, widthMul = 1) {
  const f = color(p.f, pal);
  const s = color(p.s, pal);
  if (f && !p.line) {
    ctx.fillStyle = f;
    ctx.fill(path);
  }
  if (s) {
    ctx.strokeStyle = s;
    ctx.lineWidth = Math.max((p.w ?? 2) * widthMul, 1.2 / scale);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.stroke(path);
  }
}

/** Picks the palette color that will read best as line art on a light page. */
export function metal(pal: string[]): string {
  for (const i of [2, 0, 1, 3]) if (pal[i] && contrast(pal[i], "#ffffff") >= 1.5) return pal[i];
  return "#b8963e";
}

export { darken, lighten, vintage };
