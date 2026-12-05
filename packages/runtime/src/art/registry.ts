/**
 * Motif registry. On the storefront each style chunk carries its own copy of
 * this module and is fed the art chunk for the current occasion
 * (glintfox-art-<occasion>.js) through `kit.addArt`. The admin registers the
 * whole library once (art/motifs.ts).
 */
import type { Prim } from "./prims";

export const ART: Record<string, Prim[]> = {};

export function addArt(motifs: Record<string, Prim[]>): void {
  Object.assign(ART, motifs);
}

/** A motif by id; an unknown id draws nothing rather than failing. */
export const getMotif = (id: string): Prim[] => ART[id] ?? ART.star ?? [];
