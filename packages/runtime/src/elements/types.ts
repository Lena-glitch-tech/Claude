import type { Pack } from "@glintfox/core";
import type { Box } from "../safezones";
import type { StyleKit } from "../styles/types";

export interface SceneCtx {
  doc: Document;
  root: HTMLElement;
  /** Fixed viewport layer (canvas, corners, frame). */
  fx: HTMLElement;
  /** Page layer in document coordinates (header, hero, badges, corner ribbon). */
  pg: HTMLElement;
  /** Interactive UI layer (controls, promo bar). */
  ui: HTMLElement;
  pack: Pack;
  kit: StyleKit | null;
  mobile: boolean;
  /** False under reduced motion, "always static", user pause or degradation. */
  animate: () => boolean;
  /** Viewport width/height of the decorated area. */
  width(): number;
  height(): number;
  /** Viewport rect → page-layer coordinates. */
  toLayer(r: DOMRect | Box): Box;
  /** Safe-zone boxes in viewport coordinates (cached briefly). */
  safe(): Box[];
  find(kind: "header" | "hero"): HTMLElement | null;
  now(): number;
  storage: Storage | null;
}

export interface Mounted {
  update(): void;
  destroy(): void;
  setPaused?(paused: boolean): void;
}

export const el = <K extends keyof HTMLElementTagNameMap>(doc: Document, tag: K, cls: string, parent?: HTMLElement): HTMLElementTagNameMap[K] => {
  const e = doc.createElement(tag);
  e.className = cls;
  parent?.appendChild(e);
  return e;
};

/** Positions via transform: moving decor (e.g. following a sticky header) never counts as layout shift. */
export const at = (x: number, y: number) => `transform:translate(${Math.round(x)}px,${Math.round(y)}px)`;
export const px = (b: Box) => `${at(b.x, b.y)};width:${Math.round(b.w)}px;height:${Math.round(b.h)}px`;
