import { describe, expect, it } from "vitest";
import {
  BILLING,
  can,
  computeBillingState,
  createPack,
  daysLeft,
  defaultConfig,
  enforcePlan,
  planAt,
  planViolations,
  seasonPassExpiry,
  type GlintfoxConfig,
} from "../src";

const DAY = 864e5;
const now = Date.parse("2026-12-03T00:00:00Z");

function paidConfig(): GlintfoxConfig {
  const cfg = defaultConfig();
  cfg.enabled = true;
  cfg.poweredBy = false;
  const xmas = createPack("christmas", "classic");
  xmas.elements.ribbon.on = true;
  xmas.elements.cursor.on = true;
  xmas.elements.particles.shape = "custom";
  xmas.elements.particles.image = "https://cdn.shopify.com/s/files/flake.png";
  cfg.packs = [xmas, createPack("new-year", "luxe"), createPack("diwali", "doodle")];
  cfg.activePackId = "christmas-classic";
  cfg.schedule = [
    { id: "ny", packId: "new-year-luxe", start: "2026-12-27T00:00", end: "2027-01-03T00:00", tz: "local", countries: [], repeat: "none", priority: 10 },
    { id: "dw", packId: "diwali-doodle", start: "2027-10-22T00:00", end: "2027-11-01T00:00", tz: "UTC", countries: ["IN"], repeat: "none", priority: 10 },
  ];
  return cfg;
}

describe("entitlements", () => {
  it("free plan is limited to flat + doodle and three elements", () => {
    expect(can.useStyle("free", "flat")).toBe(true);
    expect(can.useStyle("free", "classic")).toBe(false);
    expect(can.useElement("free", "particles")).toBe(true);
    expect(can.useElement("free", "ribbon")).toBe(false);
    expect(can.schedule("free")).toBe(false);
    // Shopify App Store requirement 5.1.4: storefront branding is never a plan gate.
    expect(can.hidePoweredBy("free")).toBe(true);
  });

  it("season pass unlocks styles and scheduling but not geo; pro unlocks everything", () => {
    expect(can.useStyle("season", "classic")).toBe(true);
    expect(can.schedule("season")).toBe(true);
    expect(can.geo("season")).toBe(false);
    expect(can.geo("pro")).toBe(true);
  });
});

describe("enforcePlan", () => {
  it("downgrades a paid config to free", () => {
    const out = enforcePlan(paidConfig(), "free");
    expect(out.schedule).toEqual([]);
    expect(out.poweredBy).toBe(false); // stays as the merchant chose
    const xmas = out.packs.find((p) => p.id === "christmas-classic")!;
    expect(xmas.style).toBe("flat");
    expect(xmas.elements.ribbon.on).toBe(false);
    expect(xmas.elements.cursor.on).toBe(false);
    expect(xmas.elements.particles.shape).toBe("snow");
    expect(xmas.elements.particles.image).toBe("");
    expect(out.activePackId).toBe("christmas-classic");
  });

  it("season pass drops geo-targeted entries but keeps the rest", () => {
    const out = enforcePlan(paidConfig(), "season");
    expect(out.schedule.map((e) => e.id)).toEqual(["ny"]);
    expect(out.poweredBy).toBe(false);
    expect(out.packs[0].style).toBe("classic");
  });

  it("pro keeps everything", () => {
    const cfg = paidConfig();
    expect(enforcePlan(cfg, "pro")).toEqual({ ...cfg, plan: "pro" });
  });

  it("is idempotent and does not mutate input", () => {
    const cfg = paidConfig();
    const snapshot = JSON.stringify(cfg);
    const once = enforcePlan(cfg, "free");
    expect(enforcePlan(once, "free")).toEqual(once);
    expect(JSON.stringify(cfg)).toBe(snapshot);
  });

  it("planViolations explains what a downgrade would remove", () => {
    const v = planViolations(paidConfig(), "free");
    expect(v.join("\n")).toMatch(/live pack/);
    expect(v.join("\n")).toMatch(/Scheduling/);
    expect(v.join("\n")).toMatch(/classic/);
    expect(v.join("\n")).not.toMatch(/Powered by/);
    expect(planViolations(paidConfig(), "pro")).toEqual([]);
  });
});

describe("planAt (storefront-side expiry)", () => {
  it("falls back to free once the season pass expires", () => {
    expect(planAt({ plan: "season", planExpiresAt: now + DAY }, now)).toBe("season");
    expect(planAt({ plan: "season", planExpiresAt: now - 1 }, now)).toBe("free");
    expect(planAt({ plan: "pro", planExpiresAt: 0 }, now)).toBe("pro");
  });
});

describe("billing state", () => {
  const iso = (t: number) => new Date(t).toISOString();

  it("free when nothing purchased", () => {
    expect(computeBillingState({ subscriptions: [], oneTimePurchases: [] }, now)).toEqual({ plan: "free", expiresAt: 0, source: "none" });
  });

  it("active Pro subscription wins", () => {
    const s = computeBillingState(
      {
        subscriptions: [{ name: BILLING.PRO_ANNUAL, status: "ACTIVE" }],
        oneTimePurchases: [{ name: BILLING.SEASON_PASS, status: "ACTIVE", createdAt: iso(now - DAY) }],
      },
      now,
    );
    expect(s.plan).toBe("pro");
    expect(s.subscriptionName).toBe(BILLING.PRO_ANNUAL);
  });

  it("ignores cancelled, pending, declined and unknown subscriptions", () => {
    for (const status of ["CANCELLED", "PENDING", "DECLINED", "FROZEN", "EXPIRED"]) {
      expect(computeBillingState({ subscriptions: [{ name: BILLING.PRO_MONTHLY, status }], oneTimePurchases: [] }, now).plan).toBe("free");
    }
    expect(computeBillingState({ subscriptions: [{ name: "Some Other App Plan", status: "ACTIVE" }], oneTimePurchases: [] }, now).plan).toBe("free");
  });

  it("season pass lasts exactly 60 days", () => {
    const bought = now - 59 * DAY;
    const s = computeBillingState({ subscriptions: [], oneTimePurchases: [{ name: BILLING.SEASON_PASS, status: "ACTIVE", createdAt: iso(bought) }] }, now);
    expect(s.plan).toBe("season");
    expect(s.expiresAt).toBe(bought + 60 * DAY);
    expect(daysLeft(s, now)).toBe(1);
    const expired = computeBillingState({ subscriptions: [], oneTimePurchases: [{ name: BILLING.SEASON_PASS, status: "ACTIVE", createdAt: iso(now - 60 * DAY) }] }, now);
    expect(expired.plan).toBe("free");
  });

  it("stacks back-to-back season passes", () => {
    const first = now - 50 * DAY;
    const second = now - 10 * DAY; // bought while the first was still running
    expect(
      seasonPassExpiry(
        [
          { name: BILLING.SEASON_PASS, status: "ACTIVE", createdAt: iso(second) },
          { name: BILLING.SEASON_PASS, status: "ACTIVE", createdAt: iso(first) },
          { name: BILLING.SEASON_PASS, status: "DECLINED", createdAt: iso(now) },
        ],
        false,
      ),
    ).toBe(first + 120 * DAY);
  });

  it("test charges only count when allowed (dev stores)", () => {
    const input = { subscriptions: [{ name: BILLING.PRO_MONTHLY, status: "ACTIVE", test: true }], oneTimePurchases: [] };
    expect(computeBillingState(input, now, false).plan).toBe("free");
    expect(computeBillingState(input, now, true).plan).toBe("pro");
  });
});
