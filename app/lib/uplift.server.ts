import { parseDraft, upliftStats, type UpliftResult } from "@glintfox/core";
import prisma from "../db.server";

/** Aggregate rows are kept for 13 months (395 days, the shortest 13 months), then deleted. */
export const UPLIFT_RETENTION_DAYS = 395;

export interface UpliftHit {
  shop: string;
  testId: string;
  group: "h" | "d";
  /** "v" a visit in the test, "a" it added to cart, "o" a completed checkout. */
  kind: "v" | "a" | "o";
  /** Orders: total in cents and its currency (counted as revenue only in the shop currency). */
  cents?: number;
  currency?: string;
}

/** Largest order value accepted from the pixel (cents): keeps one bad request from skewing revenue. */
export const MAX_ORDER_CENTS = 10_000_000;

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
  const { s, t, g, e, m, c } = o;
  if (typeof s !== "string" || !SHOP.test(s)) return null;
  if (typeof t !== "string" || !/^[a-z0-9]{1,16}$/.test(t)) return null;
  if (g !== "h" && g !== "d") return null;
  if (e !== "v" && e !== "a" && e !== "o") return null;
  if (e !== "o") return { shop: s, testId: t, group: g, kind: e };
  if (typeof m !== "number" || !Number.isInteger(m) || m < 0 || m > MAX_ORDER_CENTS) return null;
  if (typeof c !== "string" || !/^[A-Z]{3}$/.test(c)) return null;
  return { shop: s, testId: t, group: g, kind: e, cents: m, currency: c };
}

/** Per-shop "which test is running" cache, so most hits cost one write. */
const running = new Map<string, { id: string; currency: string; at: number }>();

async function testOf(shop: string, now: number): Promise<{ id: string; currency: string }> {
  const c = running.get(shop);
  if (c && now - c.at < 60_000) return c;
  const row = await prisma.shop.findUnique({ where: { shop }, select: { config: true } });
  const b = row ? parseDraft(row.config).boost : undefined;
  const v = { id: b?.uplift.on ? b.uplift.id : "", currency: b?.currency ?? "", at: now };
  running.set(shop, v);
  if (running.size > 5000) running.delete(running.keys().next().value!);
  return v;
}

export const runningTest = async (shop: string, now = Date.now()): Promise<string> => (await testOf(shop, now)).id;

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
  const test = await testOf(hit.shop, now);
  if (test.id !== hit.testId) return false;
  const day = new Date(now).toISOString().slice(0, 10);
  // Revenue only in the shop currency: per-visit revenue is then order rate × average order value.
  const valued = hit.kind === "o" && !!test.currency && hit.currency === test.currency;
  const counts = {
    sessions: hit.kind === "v" ? 1 : 0,
    atc: hit.kind === "a" ? 1 : 0,
    orders: hit.kind === "o" ? 1 : 0,
    revenue: valued ? hit.cents! : 0,
    valued: valued ? 1 : 0,
  };
  const update = Object.fromEntries(Object.entries(counts).filter(([, v]) => v).map(([k, v]) => [k, { increment: v }]));
  await prisma.upliftDaily.upsert({
    where: { shop_testId_day_group: { shop: hit.shop, testId: hit.testId, day, group: hit.group } },
    create: { shop: hit.shop, testId: hit.testId, day, group: hit.group, ...counts },
    update,
  });
  return true;
}

/** Results for the admin; also prunes rows past the retention period. */
export async function upliftResults(shop: string, testId: string, now = Date.now()): Promise<UpliftResult | null> {
  const cutoff = new Date(now - UPLIFT_RETENTION_DAYS * 864e5).toISOString().slice(0, 10);
  await prisma.upliftDaily.deleteMany({ where: { shop, day: { lt: cutoff } } });
  if (!testId) return null;
  const rows = await prisma.upliftDaily.findMany({ where: { shop, testId } });
  // revenue is a 64-bit column (a big store can pass 2^31 cents in a day); totals stay exact as numbers.
  return upliftStats(rows.map((r) => ({ ...r, revenue: Number(r.revenue) })));
}

/** Deletes every shop's rows past retention (run from any periodic job). */
export const pruneUplift = (now = Date.now()) =>
  prisma.upliftDaily.deleteMany({ where: { day: { lt: new Date(now - UPLIFT_RETENTION_DAYS * 864e5).toISOString().slice(0, 10) } } });
