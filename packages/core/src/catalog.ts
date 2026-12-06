/**
 * How many looks Glintfox offers, for the listing, README and landing page.
 * Computed from the real lists so the marketing copy cannot drift: a test
 * checks the copy against these numbers.
 */
import { HEADER_KINDS, OCCASIONS, PARTICLE_SHAPES, STYLES } from "./types";

export function effectCounts() {
  const occasions = OCCASIONS.length;
  const styles = STYLES.length;
  /** Built-in falling effects (the merchant's own image is extra). */
  const effects = PARTICLE_SHAPES.filter((s) => s !== "custom").length;
  const garlands = HEADER_KINDS.length;
  const looks = occasions * styles;
  return { occasions, styles, effects, garlands, looks, combinations: looks * effects * garlands };
}
