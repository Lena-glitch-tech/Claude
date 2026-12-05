import { contrast, darken, lighten, vintage, type Style } from "@glintfox/core";
import { corner, frame, header, heroFrame } from "../art/pieces";
import { PARTICLE_PRIMS } from "../art/particles";
import { addArt, ART, getMotif } from "../art/registry";
import type { Paint, Prim } from "../art/prims";
import { KIT_CSS } from "../css";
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
export const attr = (name: string, v: string | number | undefined) => (v === undefined || v === "" ? "" : ` ${name}="${typeof v === "string" ? esc(v) : v}"`);

export interface SvgCtx {
  textures: Record<string, string>;
  /** Unique id for per-primitive defs (clip paths). */
  next(): string;
  /** Extra defs a primitive needs (clip paths), emitted with the rest. */
  defs: string[];
}

export interface Treatment {
  id: Style;
  /** CSS for .gf-s-<id> ribbons/badges/bar. */
  css?: string;
  /** Renders texture-only primitives (e.g. the bokeh backdrop); others skip them. */
  textured?: boolean;
  snowVariant: number;
  /** Map a palette before use (Retro mutes colors, Kawaii makes pastels). */
  palette?(pal: string[]): string[];
  /** Adds to a motif, e.g. a face (Kawaii, Cartoon). */
  decorate?(id: string, prims: Prim[]): Prim[];
  defs(pal: string[], uid: string, ctx: SvgCtx): string;
  /**
   * A filter applied once to everything that does not glow (cheaper than one
   * filter per primitive). Glowing primitives stay outside it so twinkling
   * never forces the filter to re-run.
   */
  group?(uid: string): string;
  /** SVG markup for one primitive. */
  prim(p: Prim, pal: string[], uid: string, ctx: SvgCtx): string;
  canvas(ctx: CanvasRenderingContext2D, p: Prim, path: Path2D, pal: string[], scale: number): void;
  /** Replaces the default SVG / canvas rendering (Pixel Art rasterises). */
  svg?(prims: Prim[], pal: string[], o: SvgOpts, fallback: (prims: Prim[]) => string): string;
  paint?(ctx: CanvasRenderingContext2D, prims: Prim[], pal: string[], scale: number, fallback: () => void): void;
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

/** Clips `inner` markup to the shape of `p` (stitches and patterns that stay inside a shape). */
export function clipped(p: Prim, ctx: SvgCtx, inner: string): string {
  const id = ctx.next();
  ctx.defs.push(`<clipPath id="${id}"><path d="${p.d}"/></clipPath>`);
  return `<g clip-path="url(#${id})">${inner}</g>`;
}

/** Whether a primitive is a filled area worth decorating (not a hairline or highlight). */
/** Placement scale of a primitive (1 unless shrunk into a header or corner). */
export const K = (p: Prim) => p.k ?? 1;

export const isArea = (p: Prim) => !p.line && p.f !== undefined && (p.o ?? 1) > 0.6 && p.d.length > 40;

export function makeKit(t: Treatment): StyleKit {
  const cache: Record<string, Prim[]> = {};
  const motif = (id: string): Prim[] => {
    if (cache[id]) return cache[id];
    const base = getMotif(id);
    const out = t.decorate ? t.decorate(id, base) : base;
    if (ART[id]) cache[id] = out;
    return out;
  };
  const kit: StyleKit = {
    id: t.id,
    snowVariant: t.snowVariant,
    textures: {},
    css: KIT_CSS + (t.css ?? ""),
    mount: { header: mountHeader, corners: mountCorners, hero: mountHero },
    addArt(motifs) {
      addArt(motifs);
      for (const k of Object.keys(motifs)) delete cache[k];
    },
    svg(prims: Prim[], palette: string[], o: SvgOpts) {
      const pal = t.palette ? t.palette(palette) : palette;
      const render = (list: Prim[]) => {
        const uid = `fe${(++uidSeq).toString(36)}`;
        let n = 0;
        const ctx: SvgCtx = { textures: kit.textures, next: () => `${uid}c${(n++).toString(36)}`, defs: [] };
        let body = "";
        let glow = "";
        for (const p of list) {
          if (p.tex && p.f === undefined && p.s === undefined && !(t.textured && kit.textures[p.tex])) continue;
          const m = t.prim(p, pal, uid, ctx);
          if (p.glow && t.group) glow += m;
          else body += m;
        }
        if (t.group) body = `<g${t.group(uid)}>${body}</g>${glow}`;
        return (
          `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${o.vb ?? `0 0 ${o.w} ${o.h}`}" width="${o.w}" height="${o.h}"` +
          ` aria-hidden="true" focusable="false" overflow="visible"${attr("class", o.cls)}>` +
          `<defs>${t.defs(pal, uid, ctx)}${ctx.defs.join("")}</defs>${body}</svg>`
        );
      };
      return t.svg ? t.svg(prims, pal, o, render) : render(prims);
    },
    paint(ctx, prims, palette, scale) {
      const pal = t.palette ? t.palette(palette) : palette;
      const draw = () => {
        for (const p of prims) {
          ctx.save();
          ctx.globalAlpha *= p.o ?? 1;
          t.canvas(ctx, p, new Path2D(p.d), pal, scale);
          ctx.restore();
        }
      };
      if (t.paint) t.paint(ctx, prims, pal, scale, draw);
      else draw();
    },
    motif,
    particle: (shape) => PARTICLE_PRIMS[shape] ?? PARTICLE_PRIMS.snow,
    header: (kind, W, H, motifs, o = {}) => header(kind, W, H, motifs, { ...o, get: motif }),
    corner: (size, motifs) => corner(size, motifs, motif),
    frame: (W, H, motifs) => frame(W, H, motifs, motif),
    heroFrame: (W, H, motifs) => heroFrame(W, H, motifs, motif),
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
