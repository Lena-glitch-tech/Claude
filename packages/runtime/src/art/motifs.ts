/**
 * The whole motif library, drawn once. Used by the admin, the placement
 * preview and tests; storefront style chunks never import this module.
 */
import * as LIB from "./library";
import type { Prim } from "./prims";

export const MOTIFS: Record<string, Prim[]> = Object.fromEntries(
  Object.entries(LIB as Record<string, () => Prim[]>).map(([id, make]) => [id, make()]),
);

export const MOTIF_IDS = Object.keys(MOTIFS);
export { PARTICLE_PRIMS } from "./particles";
