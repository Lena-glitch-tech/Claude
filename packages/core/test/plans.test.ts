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
  LEGACY_BILLING,
  passExpiry,
  PRICES,
  yearlySaving,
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

  it("Holiday Pass and Decor unlock every look and scheduling; Growth adds sales tools and geo", () => {
    for (const plan of ["holiday", "decor"] as const) {
      expect(can.useStyle(plan, "classic")).toBe(true);
      expect(can.useElement(plan, "ribbon")).toBe(true);
      expect(can.schedule(plan)).toBe(true);
      expect(can.upload(plan)).toBe(true);
      expect(can.geo(plan)).toBe(false);
      expect(can.boosters(plan)).toBe(false);
      expect(can.uplift(plan)).toBe(false);
    }
    expect(can.geo("growth")).toBe(true);
    expect(can.boosters("growth")).toBe(true);
    expect(can.uplift("growth")).toBe(true);
  });

  it("prices: about ten months for a year, savings rounded", () => {
    expect(PRICES.holidayPass).toMatchObject({ amount: 14.99, days: 120 });
    expect(yearlySaving(PRICES.decorMonthly.amount, PRICES.decorAnnual.amount)).toBe(32);
    expect(yearlySaving(PRICES.growthMonthly.amount, PRICES.growthAnnual.amount)).toBe(17);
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

  it("Holiday Pass drops geo-targeted entries but keeps the rest", () => {
    const out = enforcePlan(paidConfig(), "holiday");
    expect(out.schedule.map((e) => e.id)).toEqual(["ny"]);
    expect(out.poweredBy).toBe(false);
    expect(out.packs[0].style).toBe("classic");
  });

  it("Growth keeps everything", () => {
    const cfg = paidConfig();
    expect(enforcePlan(cfg, "growth")).toEqual({ ...cfg, plan: "growth" });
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
    expect(planViolations(paidConfig(), "growth")).toEqual([]);
    expect(planViolations(paidConfig(), "decor")).toEqual(["Geo-targeting needs Growth."]);
  });
});

describe("planAt (storefront-side expiry)", () => {
  it("falls back to free once the Holiday Pass expires", () => {
    expect(planAt({ plan: "holiday", planExpiresAt: now + DAY }, now)).toBe("holiday");
    expect(planAt({ plan: "holiday", planExpiresAt: now - 1 }, now)).toBe("free");
    expect(planAt({ plan: "growth", planExpiresAt: 0 }, now)).toBe("growth");
  });
});

describe("billing state", () => {
  const iso = (t: number) => new Date(t).toISOString();

  it("free when nothing purchased", () => {
    expect(computeBillingState({ subscriptions: [], oneTimePurchases: [] }, now)).toEqual({ plan: "free", expiresAt: 0, source: "none" });
  });

  it("an active subscription wins over a pass", () => {
    const s = computeBillingState(
      {
        subscriptions: [{ name: BILLING.DECOR_ANNUAL, status: "ACTIVE" }],
        oneTimePurchases: [{ name: BILLING.HOLIDAY_PASS, status: "ACTIVE", createdAt: iso(now - DAY) }],
      },
      now,
    );
    expect(s).toEqual({ plan: "decor", expiresAt: 0, source: "subscription", subscriptionName: BILLING.DECOR_ANNUAL });
    expect(computeBillingState({ subscriptions: [{ name: BILLING.GROWTH_MONTHLY, status: "ACTIVE" }], oneTimePurchases: [] }, now).plan).toBe("growth");
  });

  it("the higher plan wins if two subscriptions are active mid-switch", () => {
    const subs = [
      { name: BILLING.DECOR_MONTHLY, status: "ACTIVE" },
      { name: BILLING.GROWTH_ANNUAL, status: "ACTIVE" },
    ];
    expect(computeBillingState({ subscriptions: subs, oneTimePurchases: [] }, now).subscriptionName).toBe(BILLING.GROWTH_ANNUAL);
  });

  it("earlier Pro subscriptions keep everything (Growth) at their own price", () => {
    for (const name of [LEGACY_BILLING.PRO_MONTHLY, LEGACY_BILLING.PRO_ANNUAL]) {
      const s = computeBillingState({ subscriptions: [{ name, status: "ACTIVE" }], oneTimePurchases: [] }, now);
      expect(s).toMatchObject({ plan: "growth", subscriptionName: name });
    }
  });

  it("ignores cancelled, pending, declined and unknown subscriptions", () => {
    for (const status of ["CANCELLED", "PENDING", "DECLINED", "FROZEN", "EXPIRED"]) {
      expect(computeBillingState({ subscriptions: [{ name: BILLING.GROWTH_MONTHLY, status }], oneTimePurchases: [] }, now).plan).toBe("free");
    }
    expect(computeBillingState({ subscriptions: [{ name: "Some Other App Plan", status: "ACTIVE" }], oneTimePurchases: [] }, now).plan).toBe("free");
  });

  it("a Holiday Pass lasts exactly 120 days", () => {
    const bought = now - 119 * DAY;
    const s = computeBillingState({ subscriptions: [], oneTimePurchases: [{ name: BILLING.HOLIDAY_PASS, status: "ACTIVE", createdAt: iso(bought) }] }, now);
    expect(s).toEqual({ plan: "holiday", expiresAt: bought + 120 * DAY, source: "pass" });
    expect(daysLeft(s, now)).toBe(1);
    const expired = computeBillingState({ subscriptions: [], oneTimePurchases: [{ name: BILLING.HOLIDAY_PASS, status: "ACTIVE", createdAt: iso(now - 120 * DAY) }] }, now);
    expect(expired.plan).toBe("free");
  });

  it("an earlier Season Pass still gives its 60 days", () => {
    const bought = now - 59 * DAY;
    const s = computeBillingState({ subscriptions: [], oneTimePurchases: [{ name: LEGACY_BILLING.SEASON_PASS, status: "ACTIVE", createdAt: iso(bought) }] }, now);
    expect(s).toMatchObject({ plan: "holiday", expiresAt: bought + 60 * DAY });
  });

  it("stacks back-to-back passes, old and new", () => {
    const first = now - 50 * DAY;
    const second = now - 10 * DAY; // bought while the first was still running
    expect(
      passExpiry(
        [
          { name: BILLING.HOLIDAY_PASS, status: "ACTIVE", createdAt: iso(second) },
          { name: LEGACY_BILLING.SEASON_PASS, status: "ACTIVE", createdAt: iso(first) },
          { name: BILLING.HOLIDAY_PASS, status: "DECLINED", createdAt: iso(now) },
        ],
        false,
      ),
    ).toBe(first + 180 * DAY);
  });

  it("test charges only count when allowed (dev stores)", () => {
    const input = { subscriptions: [{ name: BILLING.GROWTH_MONTHLY, status: "ACTIVE", test: true }], oneTimePurchases: [] };
    expect(computeBillingState(input, now, false).plan).toBe("free");
    expect(computeBillingState(input, now, true).plan).toBe("growth");
  });
});
