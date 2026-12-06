/**
 * Booster numbers: elements push event keys ("rb.v", "ad.o") here; the booster
 * chunk sends them, as aggregate counts, when the merchant has numbers on and
 * the shopper allows analytics. Until then they just wait in the queue.
 */
import type { StatKey } from "@glintfox/core";
export { STAT_KEYS, type StatKey } from "@glintfox/core";

export function stat(k: StatKey): void {
  const g = ((window as unknown as { Glintfox?: { q?: { push(k: string): unknown } } }).Glintfox ??= {});
  (g.q ??= [] as string[]).push(k);
}
