import { createHash } from "node:crypto";
import { can, compileForStorefront, livePackIds, planIssues, withDefaultTranslations, type GlintfoxConfig, type PlanIssue } from "@glintfox/core";
import prisma from "../db.server";
import { assertNoUserErrors, gql, type AdminGraphql } from "./admin.server";
import { resolveBadgeItems } from "./badges.server";
import { getBilling, type BillingInfo } from "./billing.server";
import { syncPixel } from "./pixel.server";
import { loadShop, saveConfig, setTimezone } from "./shop.server";
import { forgetRunningTest } from "./uplift.server";
import { forgetStats } from "./stats.server";
import { resolveAdventProducts } from "./advent.server";
import { fetchShopTimezone, getShopLanguages } from "./theme.server";

/** Where storefronts send booster numbers; empty without an app URL (tests, local builds). */
export const statsEndpoint = (shop: string, appUrl = process.env.SHOPIFY_APP_URL ?? "") =>
  appUrl ? `${appUrl.replace(/\/$/, "")}/api/stats?s=${encodeURIComponent(shop)}` : "";

export const METAFIELD = { namespace: "glintfox", key: "config" } as const;

const SET_METAFIELD = `#graphql
  mutation GlintfoxPublish($metafields: [MetafieldsSetInput!]!) {
    metafieldsSet(metafields: $metafields) { metafields { id } userErrors { field message } }
  }`;

export interface PublishResult {
  ok: true;
  bytes: number;
  plan: BillingInfo["plan"];
  issues: PlanIssue[];
  changed: boolean;
  /** The impact-test pixel after publishing; "error" when it could not be changed (e.g. scopes not yet approved). */
  pixel: "on" | "off" | "error";
}

/**
 * Compiles the draft for the storefront and writes it to the app-owned
 * AppInstallation metafield read by the app embed. Idempotent: skips the
 * write when nothing changed.
 */
export async function publish(admin: AdminGraphql, shop: string, now = Date.now()): Promise<PublishResult> {
  const [{ config, timezone }, billing, tz] = await Promise.all([loadShop(shop), getBilling(admin, now), fetchShopTimezone(admin)]);
  // Schedules, the shipping cut-off, advent days and repeating countdowns all run on shop time:
  // take it from Shopify on every publish (merchants can change it in their settings).
  if (tz && tz !== config.tz) config.tz = tz;
  if (tz && tz !== timezone) await setTimezone(shop, tz);

  // Resolve badge rules into product handles for live packs.
  const live = new Set(livePackIds(config));
  for (const pack of config.packs) {
    if (live.has(pack.id) && pack.elements.badges.on) {
      try {
        pack.elements.badges.items = await resolveBadgeItems(admin, pack.elements.badges);
      } catch (e) {
        console.warn("[glintfox] badge resolution failed; keeping previous items", e);
      }
    }
  }
  // Products behind advent doors: title and picture travel in the snapshot.
  if (config.boost?.advent.on) {
    try {
      config.boost = { ...config.boost, advent: await resolveAdventProducts(admin, config.boost.advent) };
    } catch (e) {
      console.warn("[glintfox] advent products not resolved; keeping previous ones", e);
    }
  }
  const draft: GlintfoxConfig = { ...config, plan: billing.plan, planExpiresAt: billing.expiresAt };
  await saveConfig(shop, draft);

  // Default ribbon and badge texts travel in every language the store sells in.
  const langs = await getShopLanguages(admin);
  const localized: GlintfoxConfig = langs.length > 1 ? { ...draft, packs: draft.packs.map((p) => (live.has(p.id) ? withDefaultTranslations(p, langs) : p)) } : draft;
  const snapshot = compileForStorefront(localized, { plan: billing.plan, planExpiresAt: billing.expiresAt, now, statsUrl: statsEndpoint(shop) });
  const value = JSON.stringify(snapshot);
  const hash = createHash("sha256").update(value).digest("hex");
  const row = await prisma.shop.findUnique({ where: { shop }, select: { publishedHash: true } });
  const changed = row?.publishedHash !== hash;

  if (changed) {
    const data = await gql<{ metafieldsSet: { userErrors: { field: string[] | null; message: string }[] } }>(admin, SET_METAFIELD, {
      metafields: [{ ownerId: billing.installationId, namespace: METAFIELD.namespace, key: METAFIELD.key, type: "json", value }],
    });
    assertNoUserErrors(data.metafieldsSet.userErrors, "metafieldsSet");
    await prisma.shop.update({ where: { shop }, data: { publishedAt: new Date(now), publishedHash: hash } });
  }

  // The impact-test pixel runs only while a Growth shop's test is on.
  let pixel: PublishResult["pixel"];
  try {
    pixel = await syncPixel(admin, can.uplift(billing.plan) && !!draft.enabled && !!draft.boost?.uplift.on && !!draft.boost.uplift.id);
  } catch (e) {
    console.warn("[glintfox] web pixel sync failed", e);
    pixel = "error";
  }
  forgetRunningTest(shop);
  forgetStats(shop);
  return { ok: true, bytes: Buffer.byteLength(value), plan: billing.plan, issues: planIssues(draft, billing.plan), changed, pixel };
}
