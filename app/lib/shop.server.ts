import { defaultConfig, parseDraft, type GlintfoxConfig } from "@glintfox/core";
import prisma from "../db.server";
import { forgetStats } from "./stats.server";
import { forgetRunningTest } from "./uplift.server";

export interface ShopRecord {
  shop: string;
  config: GlintfoxConfig;
  timezone: string;
  publishedAt: Date | null;
  publishedHash: string | null;
}

/** Loads the shop's draft config, creating a default one on first visit. */
export async function loadShop(shop: string): Promise<ShopRecord> {
  let row = await prisma.shop.findUnique({ where: { shop } });
  if (!row) {
    row = await prisma.shop.create({ data: { shop, config: JSON.stringify(defaultConfig()) } });
  }
  return {
    shop,
    config: parseDraft(row.config),
    timezone: row.timezone,
    publishedAt: row.publishedAt,
    publishedHash: row.publishedHash,
  };
}

/** Normalises and stores the draft. Returns what was stored plus any warnings. */
export async function saveConfig(shop: string, input: unknown): Promise<{ config: GlintfoxConfig; warnings: string[] }> {
  const warnings: string[] = [];
  const config = parseDraft(input, warnings);
  await prisma.shop.upsert({
    where: { shop },
    create: { shop, config: JSON.stringify(config) },
    update: { config: JSON.stringify(config) },
  });
  return { config, warnings };
}

/** Applies `fn` to the current draft and saves it. */
export async function updateConfig(shop: string, fn: (cfg: GlintfoxConfig) => void | GlintfoxConfig): Promise<GlintfoxConfig> {
  const { config } = await loadShop(shop);
  const next = fn(config) ?? config;
  return (await saveConfig(shop, next)).config;
}

export async function setTimezone(shop: string, timezone: string) {
  await prisma.shop.update({ where: { shop }, data: { timezone } });
}

/** shop/redact: erases every row we hold for the shop (a test checks each model with a `shop` column is listed). */
export async function deleteShopData(shop: string) {
  await prisma.$transaction([
    prisma.shop.deleteMany({ where: { shop } }),
    prisma.upload.deleteMany({ where: { shop } }),
    prisma.billingEvent.deleteMany({ where: { shop } }),
    prisma.session.deleteMany({ where: { shop } }),
    prisma.upliftDaily.deleteMany({ where: { shop } }),
    prisma.toolDaily.deleteMany({ where: { shop } }),
  ]);
  forgetStats(shop);
  forgetRunningTest(shop);
}
