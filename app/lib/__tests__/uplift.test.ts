import { describe, expect, it, vi } from "vitest";

const rows: Record<string, { sessions: number; atc: number }> = {};
vi.mock("../../db.server", () => ({
  default: {
    shop: { findUnique: async ({ where }: { where: { shop: string } }) => (where.shop === "a.myshopify.com" ? { config: JSON.stringify({ v: 1, boost: { uplift: { on: true, id: "t1" } } }) } : null) },
    upliftDaily: {
      upsert: async ({ where, create, update }: any) => {
        const k = JSON.stringify(where.shop_testId_day_group);
        if (!rows[k]) rows[k] = { sessions: create.sessions, atc: create.atc };
        else for (const f of ["sessions", "atc"] as const) if (update[f]) rows[k][f] += update[f].increment;
      },
    },
  },
}));

import { allow, parseHit, recordHit } from "../uplift.server";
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
    expect(Object.values(rows)).toEqual([{ sessions: 1, atc: 1 }]);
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
