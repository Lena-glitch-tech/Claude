import { can, parseDraft, planAt, STAT_KEYS, type StatKey } from "@glintfox/core";
import prisma from "../db.server";
import { UPLIFT_RETENTION_DAYS } from "./uplift.server";

/**
 * Booster numbers: how many shopper visits saw or used each tool, per day.
 * The storefront sends a short list of event keys; only the counts are stored.
 */
const SHOP = /^[a-z0-9][a-z0-9-]{0,60}\.myshopify\.com$/;

/** Validates a request: the shop from the query, a JSON list of known keys from the body. */
export function parseStats(shop: string | null, body: string): { shop: string; keys: StatKey[] } | null {
  if (!shop || !SHOP.test(shop) || body.length > 400) return null;
  let v: unknown;
  try {
    v = JSON.parse(body);
  } catch {
    return null;
  }
  if (!Array.isArray(v) || !v.length || v.length > STAT_KEYS.length) return null;
  if (!v.every((k) => (STAT_KEYS as readonly unknown[]).includes(k))) return null;
  return { shop, keys: [...new Set(v as StatKey[])] };
}

/** Per-shop "are numbers on" cache, so most requests cost only the writes. */
const on = new Map<string, { on: boolean; at: number }>();

export async function statsOn(shop: string, now = Date.now()): Promise<boolean> {
  const c = on.get(shop);
  if (c && now - c.at < 60_000) return c.on;
  const row = await prisma.shop.findUnique({ where: { shop }, select: { config: true } });
  const cfg = row ? parseDraft(row.config) : null;
  const v = !!cfg && can.boosters(planAt(cfg, now)) && !!cfg.boost?.stats;
  on.set(shop, { on: v, at: now });
  if (on.size > 5000) on.delete(on.keys().next().value!);
  return v;
}

export const forgetStats = (shop: string) => on.delete(shop);

export async function recordStats(shop: string, keys: StatKey[], now = Date.now()): Promise<boolean> {
  if (!(await statsOn(shop, now))) return false;
  const day = new Date(now).toISOString().slice(0, 10);
  await prisma.$transaction(
    keys.map((key) =>
      prisma.toolDaily.upsert({
        where: { shop_day_key: { shop, day, key } },
        create: { shop, day, key, n: 1 },
        update: { n: { increment: 1 } },
      }),
    ),
  );
  return true;
}

export type ToolNumbers = Partial<Record<StatKey, number>>;

/** Totals per key over the last `days` days (UTC), for the admin. */
export async function toolNumbers(shop: string, days = 30, now = Date.now()): Promise<ToolNumbers> {
  const since = new Date(now - (days - 1) * 864e5).toISOString().slice(0, 10);
  const rows = await prisma.toolDaily.groupBy({ by: ["key"], where: { shop, day: { gte: since } }, _sum: { n: true } });
  const out: ToolNumbers = {};
  for (const r of rows) if ((STAT_KEYS as readonly string[]).includes(r.key)) out[r.key as StatKey] = r._sum.n ?? 0;
  return out;
}

/** Deletes every shop's rows past retention (13 months, like the impact test). */
export const pruneStats = (now = Date.now()) =>
  prisma.toolDaily.deleteMany({ where: { day: { lt: new Date(now - UPLIFT_RETENTION_DAYS * 864e5).toISOString().slice(0, 10) } } });
