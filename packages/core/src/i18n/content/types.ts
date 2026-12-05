import type { Collection } from "../../collections";
import type { Occasion, Style } from "../../types";

/**
 * Translated catalogue text for one language:
 * occasions as [label, default badge, default ribbon],
 * styles as [label, description],
 * collections as [label, blurb, when],
 * groups as [seasonal, holidays, sale events].
 */
export interface Content {
  occ: Record<Occasion, [string, string, string]>;
  style: Record<Style, [string, string]>;
  col: Record<Collection, [string, string, string]>;
  group: [string, string, string];
}
