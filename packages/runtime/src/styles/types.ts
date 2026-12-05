import type { CornersEl, HeaderEl, HeaderKind, HeroEl, ParticleShape, Style } from "@glintfox/core";
import type { Mounted, SceneCtx } from "../elements/types";
import type { HeaderOpts } from "../art/pieces";
import type { Prim } from "../art/prims";

export interface SvgOpts {
  w: number;
  h: number;
  /** viewBox, default "0 0 w h" */
  vb?: string;
  cls?: string;
}

/** What a style chunk provides to the core runtime. */
export interface StyleKit {
  id: Style;
  svg(prims: Prim[], palette: string[], o: SvgOpts): string;
  /** Paints primitives (100-unit box) into ctx; `scale` = device px per unit. */
  paint(ctx: CanvasRenderingContext2D, prims: Prim[], palette: string[], scale: number): void;
  motif(id: string): Prim[];
  /** Adds ornament art (an occasion's art chunk on the storefront). */
  addArt(motifs: Record<string, Prim[]>): void;
  particle(shape: Exclude<ParticleShape, "custom">): Prim[][];
  /** 0: mix every snow crystal; 1: soft dots (Classic). */
  snowVariant: number;
  header(kind: HeaderKind, W: number, H: number, motifs: string[], o?: HeaderOpts): Prim[];
  corner(size: number, motifs: string[]): Prim[];
  frame(W: number, H: number, motifs: string[]): Prim[];
  heroFrame(W: number, H: number, motifs: string[]): Prim[];
  /** Absolute URLs of textures (Classic). */
  textures: Record<string, string>;
  /** Style-specific CSS for ribbons, badges and the promo bar. */
  css: string;
  /** Art-heavy elements ship with the style chunk, so the core stays small. */
  mount: {
    header(s: SceneCtx, cfg: HeaderEl): Mounted;
    corners(s: SceneCtx, cfg: CornersEl): Mounted;
    hero(s: SceneCtx, cfg: HeroEl): Mounted;
  };
}
