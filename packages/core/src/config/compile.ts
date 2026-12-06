/**
 * Turns the admin's draft config into the compact snapshot written to the
 * storefront metafield: plan enforced, past one-off entries pruned, unused
 * packs dropped and admin-only data stripped.
 */
import { enforcePlan, livePackIds } from "../plans/plans";
import { wallToUtc } from "../schedule/tz";
import type { Boosters, GlintfoxConfig, PlanId } from "../types";
import { parseDraft as parseConfig } from "./draft";
import { anyBoostShown, southPatches } from "../boost";
import { anchorRepeat } from "../repeat";

/** Shopify JSON metafields allow much more, but every byte is inlined on every page. */
export const MAX_SNAPSHOT_BYTES = 64 * 1024;

export function compileForStorefront(
  draft: GlintfoxConfig,
  opts: {
    plan: PlanId;
    planExpiresAt: number;
    now: number;
    /** Where the storefront sends booster numbers (the app's /api/stats?s=<shop>); none = not counted. */
    statsUrl?: string;
  },
): GlintfoxConfig {
  const parsed = parseConfig({ ...draft, plan: opts.plan, planExpiresAt: opts.planExpiresAt });
  const enforced = enforcePlan(parsed, opts.plan);

  const schedule = enforced.schedule.filter(
    (e) => e.repeat === "yearly" || wallToUtc(e.end, e.tz === "local" ? "UTC" : e.tz) > opts.now - 864e5,
  );
  const live = new Set(livePackIds({ activePackId: enforced.activePackId, schedule }));
  const packs = enforced.packs
    .filter((p) => live.has(p.id))
    .map((p) => ({
      ...p,
      elements: {
        ...p.elements,
        // The rule is admin-only; the resolved handles travel in `items`.
        badges: { ...p.elements.badges, rule: { mode: "manual" as const, value: "" } },
        // Repeating countdowns start from their next end in the shop's timezone.
        ribbon: { ...p.elements.ribbon, endsAt: anchorRepeat(p.elements.ribbon.endsAt, enforced.tz, opts.now) },
      },
    }));

  const south = southPatches({ packs, boost: enforced.boost });
  // Boosters travel only when one shows or the impact test runs: the storefront
  // then loads the booster chunk whenever `boost` is present.
  // Numbers need the booster chunk too, but only when there is something to count.
  const { boost: draftBoost, ...rest } = enforced;
  let boost: Boosters | undefined;
  if (draftBoost) {
    const { ep: _ep, ...b0 } = draftBoost;
    boost = b0.stats && opts.statsUrl ? { ...b0, ep: opts.statsUrl } : b0;
  }
  const counted = !!boost?.ep && (anyBoostShown(boost) || packs.some((p) => p.elements.ribbon.on));
  const out: GlintfoxConfig = {
    ...rest,
    planExpiresAt: opts.planExpiresAt,
    schedule,
    packs,
    ...(boost && (anyBoostShown(boost) || boost.uplift.on || counted) ? { boost } : {}),
    ...(south ? { south } : {}),
  };
  return trimToSize(out);
}

/** Drops badge items (largest lists first) until the snapshot fits. */
function trimToSize(cfg: GlintfoxConfig): GlintfoxConfig {
  const size = () => new TextEncoder().encode(JSON.stringify(cfg)).length;
  while (size() > MAX_SNAPSHOT_BYTES) {
    const biggest = [...cfg.packs].sort(
      (a, b) => Object.keys(b.elements.badges.items).length - Object.keys(a.elements.badges.items).length,
    )[0];
    const keys = biggest ? Object.keys(biggest.elements.badges.items) : [];
    if (!keys.length) break;
    const keep = keys.slice(0, Math.floor(keys.length * 0.8));
    biggest.elements.badges.items = Object.fromEntries(keep.map((k) => [k, biggest.elements.badges.items[k]]));
  }
  return cfg;
}
