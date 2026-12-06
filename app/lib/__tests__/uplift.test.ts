import { describe, expect, it, vi } from "vitest";

const rows: Record<string, Record<string, number>> = {};
const tool: Record<string, number> = {};
vi.mock("../../db.server", () => ({
  default: {
    shop: {
      findUnique: async ({ where }: { where: { shop: string } }) =>
        where.shop === "a.myshopify.com"
          ? { config: JSON.stringify({ v: 1, plan: "growth", boost: { uplift: { on: true, id: "t1" }, currency: "EUR" } }) }
          : where.shop === "c.myshopify.com"
            ? { config: JSON.stringify({ v: 1, plan: "free", boost: {} }) }
            : null,
    },
    upliftDaily: {
      upsert: async ({ where, create, update }: any) => {
        const k = JSON.stringify(where.shop_testId_day_group);
        if (!rows[k]) rows[k] = { ...create };
        else for (const [f, v] of Object.entries(update) as [string, { increment: number }][]) rows[k][f] += v.increment;
        for (const f of ["shop", "testId", "day", "group"]) delete rows[k][f];
      },
    },
    toolDaily: {
      upsert: ({ where }: any) => {
        const k = `${where.shop_day_key.day}|${where.shop_day_key.key}`;
        tool[k] = (tool[k] ?? 0) + 1;
        return Promise.resolve();
      },
    },
    $transaction: (ops: Promise<unknown>[]) => Promise.all(ops),
  },
}));

import { allow, parseHit, recordHit } from "../uplift.server";
import { parseStats, recordStats } from "../stats.server";
import { pixelEndpoint } from "../pixel.server";

describe("impact-test endpoint", () => {
  it("accepts only the exact aggregate shape", () => {
    expect(parseHit('{"s":"a.myshopify.com","t":"t1","g":"h","e":"v"}')).toEqual({ shop: "a.myshopify.com", testId: "t1", group: "h", kind: "v" });
    for (const bad of [
      "",
      "not json",
      '{"s":"evil.com","t":"t1","g":"h","e":"v"}',
      '{"s":"a.myshopify.com","t":"T 1","g":"h","e":"v"}',
      '{"s":"a.myshopify.com","t":"t1","g":"x","e":"v"}',
      '{"s":"a.myshopify.com","t":"t1","g":"h","e":"checkout"}',
      '{"s":"a.myshopify.com","t":"t1","g":"h","e":"v","pad":"' + "x".repeat(400) + '"}',
    ])
      expect(parseHit(bad)).toBeNull();
  });

  it("counts only hits for the shop's running test", async () => {
    const now = Date.parse("2026-12-05T10:00:00Z");
    expect(await recordHit({ shop: "a.myshopify.com", testId: "t1", group: "d", kind: "v" }, now)).toBe(true);
    expect(await recordHit({ shop: "a.myshopify.com", testId: "t1", group: "d", kind: "a" }, now)).toBe(true);
    expect(await recordHit({ shop: "a.myshopify.com", testId: "old", group: "d", kind: "v" }, now)).toBe(false);
    expect(await recordHit({ shop: "b.myshopify.com", testId: "t1", group: "d", kind: "v" }, now)).toBe(false);
    expect(Object.values(rows)).toEqual([{ sessions: 1, atc: 1, orders: 0, revenue: 0, valued: 0 }]);
  });

  it("accepts orders with a total, and counts revenue only in the shop currency", async () => {
    expect(parseHit('{"s":"a.myshopify.com","t":"t1","g":"d","e":"o","m":4599,"c":"EUR"}')).toEqual({ shop: "a.myshopify.com", testId: "t1", group: "d", kind: "o", cents: 4599, currency: "EUR" });
    for (const bad of ['{"s":"a.myshopify.com","t":"t1","g":"d","e":"o"}', '{"s":"a.myshopify.com","t":"t1","g":"d","e":"o","m":12.5,"c":"EUR"}', '{"s":"a.myshopify.com","t":"t1","g":"d","e":"o","m":-1,"c":"EUR"}', '{"s":"a.myshopify.com","t":"t1","g":"d","e":"o","m":99999999999,"c":"EUR"}', '{"s":"a.myshopify.com","t":"t1","g":"d","e":"o","m":100,"c":"euro"}'])
      expect(parseHit(bad), bad).toBeNull();
    const now = Date.parse("2026-12-06T10:00:00Z");
    await recordHit({ shop: "a.myshopify.com", testId: "t1", group: "h", kind: "o", cents: 4599, currency: "EUR" }, now);
    await recordHit({ shop: "a.myshopify.com", testId: "t1", group: "h", kind: "o", cents: 9900, currency: "USD" }, now);
    const row = Object.entries(rows).find(([k]) => k.includes("2026-12-06"))![1];
    expect(row).toEqual({ sessions: 0, atc: 0, orders: 2, revenue: 4599, valued: 1 });
  });

  it("booster numbers: known keys only, for shops on a paid plan with numbers on", async () => {
    expect(parseStats("a.myshopify.com", '["rb.v","ad.o","rb.v"]')).toEqual({ shop: "a.myshopify.com", keys: ["rb.v", "ad.o"] });
    for (const [shop, body] of [["a.myshopify.com", '["rb.v","evil"]'], ["a.myshopify.com", "[]"], ["a.myshopify.com", "nope"], ["evil.com", '["rb.v"]'], [null, '["rb.v"]']] as const)
      expect(parseStats(shop, body), body).toBeNull();
    const now = Date.parse("2026-12-06T10:00:00Z");
    expect(await recordStats("a.myshopify.com", ["rb.v", "ad.o"], now)).toBe(true);
    expect(await recordStats("a.myshopify.com", ["rb.v"], now)).toBe(true);
    expect(await recordStats("c.myshopify.com", ["rb.v"], now)).toBe(false); // free plan
    expect(await recordStats("b.myshopify.com", ["rb.v"], now)).toBe(false); // unknown shop
    expect(tool).toEqual({ "2026-12-06|rb.v": 2, "2026-12-06|ad.o": 1 });
  });

  it("rate-limits per key per minute", () => {
    const t = 1e12;
    for (let i = 0; i < 3; i++) expect(allow("k", t, 3)).toBe(true);
    expect(allow("k", t + 1, 3)).toBe(false);
    expect(allow("k", t + 61_000, 3)).toBe(true);
  });

  it("points the pixel at the app", () => {
    expect(pixelEndpoint("https://glintfox.example/")).toBe("https://glintfox.example/api/uplift");
    expect(pixelEndpoint("")).toBe("");
  });
});
