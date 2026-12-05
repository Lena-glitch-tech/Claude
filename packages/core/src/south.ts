/** Tiny storefront half of the southern-seasons booster (no occasion tables). */
import type { Pack, SouthPatch } from "./types";

/** Countries mostly south of the equator, where the seasons are reversed. */
export const SOUTHERN_COUNTRIES = ["AU", "NZ", "ZA", "AR", "CL", "UY", "PY", "BR", "NA", "BW", "LS", "SZ", "FK", "MU", "RE", "NC", "FJ"] as const;

/** Applies a southern patch (storefront). */
export function applySouth(pack: Pack, patch: SouthPatch | undefined): Pack {
  if (!patch) return pack;
  const el = pack.elements;
  return {
    ...pack,
    occasion: patch.o,
    palette: patch.p ?? pack.palette,
    elements: {
      ...el,
      particles: patch.s ? { ...el.particles, shape: patch.s } : el.particles,
      header: patch.h ? { ...el.header, kind: patch.h } : el.header,
      ribbon: patch.r ? { ...el.ribbon, text: patch.r, tr: patch.rt } : el.ribbon,
    },
  };
}

