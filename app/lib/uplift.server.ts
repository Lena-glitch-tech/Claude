import { parseDraft, upliftStats, type UpliftResult } from "@glintfox/core";
import prisma from "../db.server";

/** Aggregate rows are kept for 13 months, then deleted. */
export const UPLIFT_RETENTION_DAYS = 400;

export interface UpliftHit {
  shop: string;
  testId: string;
  group: "h" | "d";
  kind: "v" | "a";
}

const SHOP = /^[a-z0-9][a-z0-9-]{0,60}\.myshopify\.com$/;

/** Validates a pixel request body. Returns null for anything unexpected. */
export function parseHit(body: string): UpliftHit | null {
  if (body.length > 300) return null;
  let o: Record<string, unknown>;
  try {
    o = JSON.parse(body);
  } catch {
    return null;
  }
  if (!o || typeof o !== "object") return null;
  const { s, t, g, e } = o;
  if (typeof s !== "string" || !SHOP.test(s)) return null;
  if (typeof t !== "string" || !/^[a-z0-9]{1,16}$/.test(t)) return null;
  if (g !== "h" && g !== "d") return null;
  if (e !== "v" && e !== "a") return null;
  return { shop: s, testId: t, group: g, kind: e };
}

/** Per-shop "which test is running" cache, so most hits cost one write. */
const running = new Map<string, { id: string; at: number }>();

export async function runningTest(shop: string, now = Date.now()): Promise<string> {
  const c = running.get(shop);
  if (c && now - c.at < 60_000) return c.id;
  const row = await prisma.shop.findUnique({ where: { shop }, select: { config: true } });
  const u = row ? parseDraft(row.config).boost?.uplift : undefined;
  const id = u?.on ? u.id : "";
  running.set(shop, { id, at: now });
  if (running.size > 5000) running.delete(running.keys().next().value!);
  return id;
}

export const forgetRunningTest = (shop: string) => running.delete(shop);

/**
 * Fixed-window rate limit held in memory only (the key is never stored).
 * 40 hits per key per minute is far above what one shopper's two hits need.
 */
const windows = new Map<string, { n: number; t: number }>();
export function allow(key: string, now = Date.now(), max = 40): boolean {
  const w = windows.get(key);
  if (!w || now - w.t > 60_000) {
    windows.set(key, { n: 1, t: now });
    if (windows.size > 20000) for (const [k, v] of windows) if (now - v.t > 60_000) windows.delete(k);
    return true;
  }
  return ++w.n <= max;
}

export async function recordHit(hit: UpliftHit, now = Date.now()): Promise<boolean> {
  if ((await runningTest(hit.shop, now)) !== hit.testId) return false;
  const day = new Date(now).toISOString().slice(0, 10);
  const inc = hit.kind === "v" ? { sessions: { increment: 1 } } : { atc: { increment: 1 } };
  await prisma.upliftDaily.upsert({
    where: { shop_testId_day_group: { shop: hit.shop, testId: hit.testId, day, group: hit.group } },
    create: { shop: hit.shop, testId: hit.testId, day, group: hit.group, sessions: hit.kind === "v" ? 1 : 0, atc: hit.kind === "a" ? 1 : 0 },
    update: inc,
  });
  return true;
}

/** Results for the admin; also prunes rows past the retention period. */
export async function upliftResults(shop: string, testId: string, now = Date.now()): Promise<UpliftResult | null> {
  const cutoff = new Date(now - UPLIFT_RETENTION_DAYS * 864e5).toISOString().slice(0, 10);
  await prisma.upliftDaily.deleteMany({ where: { shop, day: { lt: cutoff } } });
  if (!testId) return null;
  const rows = await prisma.upliftDaily.findMany({ where: { shop, testId } });
  return upliftStats(rows);
}

/** Deletes every shop's rows past retention (run from any periodic job). */
export const pruneUplift = (now = Date.now()) =>
  prisma.upliftDaily.deleteMany({ where: { day: { lt: new Date(now - UPLIFT_RETENTION_DAYS * 864e5).toISOString().slice(0, 10) } } });
