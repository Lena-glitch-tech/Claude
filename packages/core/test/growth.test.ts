import { describe, expect, it } from "vitest";
import { anchorRepeat, compileForStorefront, createPack, cutoffStatus, defaultConfig, enforcePlan, nextEnd, parseBoost, parseConfig, repeatOf, upliftStats, withRepeat } from "../src";

describe("repeating countdowns", () => {
  const at = "2026-12-01T17:00:00.000Z";
  it("round-trip through the endsAt string", () => {
    expect(withRepeat(at, "daily")).toBe(`${at}/1`);
    expect(withRepeat(at, "weekly")).toBe(`${at}/7`);
    expect(withRepeat(at, "none")).toBe(at);
    expect(repeatOf(`${at}/7`)).toEqual({ at, every: "weekly", tz: "" });
    expect(repeatOf(`${at}/1/America/Argentina/Buenos_Aires`)).toEqual({ at, every: "daily", tz: "America/Argentina/Buenos_Aires" });
    expect(repeatOf(at)).toEqual({ at, every: "none", tz: "" });
  });

  it("count down to the next end after now", () => {
    const now = Date.parse("2026-12-05T18:30:00Z");
    expect(new Date(nextEnd(`${at}/1`, now)!).toISOString()).toBe("2026-12-06T17:00:00.000Z");
    expect(new Date(nextEnd(`${at}/7`, now)!).toISOString()).toBe("2026-12-08T17:00:00.000Z");
    expect(nextEnd(at, now)).toBeNull(); // one-off, over
    expect(nextEnd("2026-12-24T00:00:00.000Z", now)).toBe(Date.parse("2026-12-24T00:00:00.000Z"));
    // Exactly at an end: the next one, never "0 left".
    expect(nextEnd(`${at}/1`, Date.parse("2026-12-03T17:00:00Z"))).toBe(Date.parse("2026-12-04T17:00:00Z"));
  });

  it("keep the shop's time of day across daylight saving at publish", () => {
    // 18:00 in Berlin in October (UTC+2), published after the clocks went back (UTC+1).
    const out = anchorRepeat("2026-10-20T16:00:00.000Z/1", "Europe/Berlin", Date.parse("2026-11-10T12:00:00Z"));
    expect(out).toBe("2026-11-10T17:00:00.000Z/1/Europe/Berlin");
    expect(anchorRepeat("2027-01-01T00:00:00.000Z/1", "UTC", Date.parse("2026-12-01T00:00:00Z"))).toBe("2027-01-01T00:00:00.000Z/1"); // still ahead
    expect(anchorRepeat("2027-01-01T00:00:00.000Z/7", "Asia/Tokyo", Date.parse("2026-12-01T00:00:00Z"))).toBe("2027-01-01T00:00:00.000Z/7/Asia/Tokyo");
    expect(anchorRepeat("2026-01-01T00:00:00.000Z", "UTC", Date.parse("2026-12-01T00:00:00Z"))).toBe("2026-01-01T00:00:00.000Z"); // one-off untouched
  });

  it("keep the shop's time of day across daylight saving on the storefront, without a republish", () => {
    // Published in September: every day at 18:00 Berlin (16:00 UTC in summer).
    const endsAt = anchorRepeat("2026-09-01T16:00:00.000Z/1", "Europe/Berlin", Date.parse("2026-09-10T08:00:00Z"));
    expect(endsAt).toBe("2026-09-10T16:00:00.000Z/1/Europe/Berlin");
    // Clocks went back on 25 October: 18:00 Berlin is now 17:00 UTC.
    expect(new Date(nextEnd(endsAt, Date.parse("2026-11-20T09:00:00Z"))!).toISOString()).toBe("2026-11-20T17:00:00.000Z");
    expect(new Date(nextEnd(endsAt, Date.parse("2026-11-20T17:30:00Z"))!).toISOString()).toBe("2026-11-21T17:00:00.000Z");
    // And forward again in spring: 16:00 UTC.
    expect(new Date(nextEnd(endsAt, Date.parse("2027-04-15T09:00:00Z"))!).toISOString()).toBe("2027-04-15T16:00:00.000Z");
    // Weekly, and an unknown zone falls back to plain periods.
    expect(new Date(nextEnd("2026-09-10T16:00:00.000Z/7/Europe/Berlin", Date.parse("2026-11-20T09:00:00Z"))!).toISOString()).toBe("2026-11-26T17:00:00.000Z");
    expect(new Date(nextEnd("2026-09-10T16:00:00.000Z/1/Mars/Base", Date.parse("2026-11-20T09:00:00Z"))!).toISOString()).toBe("2026-11-20T16:00:00.000Z");
  });

  it("survive parsing on the storefront and anchor at publish", () => {
    const cfg = defaultConfig();
    const pack = createPack("flash-sale", "flat");
    pack.elements.ribbon = { ...pack.elements.ribbon, on: true, kind: "bar", endsAt: "2026-12-01T17:00:00.000Z/1" };
    cfg.packs = [pack];
    cfg.activePackId = pack.id;
    cfg.tz = "UTC";
    expect(parseConfig(JSON.parse(JSON.stringify(cfg))).packs[0].elements.ribbon.endsAt).toBe("2026-12-01T17:00:00.000Z/1");
    expect(parseConfig({ ...cfg, packs: [{ ...pack, elements: { ...pack.elements, ribbon: { ...pack.elements.ribbon, endsAt: "2026-12-01T17:00:00Z/3" } } }] }).packs[0].elements.ribbon.endsAt).toBe("");
    const out = compileForStorefront(cfg, { plan: "growth", planExpiresAt: 0, now: Date.parse("2026-12-05T18:00:00Z") });
    expect(out.packs[0].elements.ribbon.endsAt).toBe("2026-12-06T17:00:00.000Z/1");
  });
});

describe("shipping cut-off", () => {
  const c = parseBoost({ cutoff: { on: true, time: "14:00", days: [1, 2, 3, 4, 5], holidays: ["2026-12-25"] } }).cutoff;
  const tz = "Europe/London";
  it("counts down to today's cut-off on a shipping day", () => {
    // Thursday 3 December 2026, 11:47 London.
    expect(cutoffStatus(c, tz, Date.parse("2026-12-03T11:47:00Z"))).toEqual({ left: 2 * 3600e3 + 13 * 60e3, day: "2026-12-03", inDays: 0 });
  });
  it("names the next shipping day after the cut-off, at weekends and on holidays", () => {
    expect(cutoffStatus(c, tz, Date.parse("2026-12-03T14:00:00Z"))).toMatchObject({ day: "2026-12-04", inDays: 1, left: 0 });
    expect(cutoffStatus(c, tz, Date.parse("2026-12-04T15:00:00Z"))).toMatchObject({ day: "2026-12-07", inDays: 3 }); // Friday → Monday
    expect(cutoffStatus(c, tz, Date.parse("2026-12-24T15:00:00Z"))).toMatchObject({ day: "2026-12-28", inDays: 4 }); // Christmas Day off
  });
  it("is off without shipping days and sanitises input", () => {
    expect(cutoffStatus({ ...c, days: [] }, tz, Date.now())).toBeNull();
    const b = parseBoost({ cutoff: { on: true, time: "25:99", days: [9, 1, 1, "2"], holidays: ["soon", "2026-12-26"] } }).cutoff;
    expect(b).toMatchObject({ on: true, time: "14:00", days: [1], holidays: ["2026-12-26"] });
    expect(parseBoost({ cutoff: { on: true, days: [] } }).cutoff.on).toBe(false);
  });
  it("needs a paid plan", () => {
    const cfg = defaultConfig();
    cfg.boost = parseBoost({ cutoff: { on: true }, stats: true });
    expect(enforcePlan(cfg, "free").boost).toMatchObject({ cutoff: { on: false }, stats: false });
    expect(enforcePlan(cfg, "growth").boost).toMatchObject({ cutoff: { on: true }, stats: true });
  });
});

describe("free-shipping second goal and advent extras", () => {
  it("keeps the second goal only above free shipping and with a label", () => {
    expect(parseBoost({ freeShip: { on: true, threshold: 50, gift: 80, giftText: "a free mug" } }).freeShip).toEqual({ on: true, threshold: 50, gift: 80, giftText: "a free mug" });
    expect(parseBoost({ freeShip: { threshold: 50, gift: 40, giftText: "x" } }).freeShip.gift).toBe(0);
    expect(parseBoost({ freeShip: { threshold: 50, gift: 80 } }).freeShip.gift).toBe(0);
  });
  it("advent doors take a picture and a product, safely", () => {
    const d = parseBoost({
      advent: {
        doors: [
          { image: "https://cdn.shopify.com/a.png", product: "red-scarf", p: { t: "Red scarf", i: "https://cdn.shopify.com/s.jpg" } },
          { image: "javascript:alert(1)", product: "../etc", p: { t: "x" } },
        ],
      },
    }).advent.doors;
    expect(d[0]).toMatchObject({ image: "https://cdn.shopify.com/a.png", product: "red-scarf", p: { t: "Red scarf", i: "https://cdn.shopify.com/s.jpg" } });
    expect(d[1]).toMatchObject({ image: "", product: "" });
    expect(d[1].p).toBeUndefined();
  });
});

describe("booster numbers in the snapshot", () => {
  const now = Date.parse("2026-12-05T12:00:00Z");
  const base = () => {
    const cfg = defaultConfig();
    cfg.packs = [createPack("christmas", "flat")];
    cfg.activePackId = cfg.packs[0].id;
    return cfg;
  };
  it("carry the endpoint only while numbers are on and something can be counted", () => {
    const url = "https://app.example/api/stats?s=a.myshopify.com";
    const cfg = base();
    cfg.boost = parseBoost({ freeShip: { on: true } });
    expect(compileForStorefront(cfg, { plan: "growth", planExpiresAt: now + 864e5, now, statsUrl: url }).boost?.ep).toBe(url);
    cfg.boost = parseBoost({ freeShip: { on: true }, stats: false });
    expect(compileForStorefront(cfg, { plan: "growth", planExpiresAt: now + 864e5, now, statsUrl: url }).boost?.ep).toBeUndefined();
    // Nothing shows and no ribbon: no booster chunk at all.
    cfg.boost = parseBoost({});
    expect(compileForStorefront(cfg, { plan: "growth", planExpiresAt: now + 864e5, now, statsUrl: url }).boost).toBeUndefined();
    // A promo bar alone is worth counting.
    cfg.packs[0].elements.ribbon.on = true;
    expect(compileForStorefront(cfg, { plan: "growth", planExpiresAt: now + 864e5, now, statsUrl: url }).boost?.ep).toBe(url);
    // A merchant cannot point it elsewhere through the draft.
    cfg.boost = { ...parseBoost({ freeShip: { on: true } }), ep: "https://evil.example/x" };
    expect(compileForStorefront(cfg, { plan: "growth", planExpiresAt: now + 864e5, now }).boost?.ep).toBeUndefined();
  });
});

describe("impact test with orders and revenue", () => {
  const rows = (h: number[], d: number[], days = 14) =>
    Array.from({ length: days }, (_, i) => {
      const day = `2026-12-${String(i + 1).padStart(2, "0")}`;
      const r = (g: string, [s, a, o, rev, v]: number[]) => ({ day, group: g, sessions: s / days, atc: a / days, orders: o / days, revenue: rev / days, valued: v / days });
      return [r("h", h), r("d", d)];
    }).flat();

  it("reports order rate, average order and revenue per visit", () => {
    // Holdout: 2,000 visits, 40 orders (36 in shop currency, 180,000 cents). Decorated: 8,000 visits, 240 orders.
    const r = upliftStats(rows([2000, 100, 40, 180000, 36], [8000, 480, 240, 1200000, 200]));
    expect(r.holdout.cr).toBeCloseTo(0.02, 6);
    expect(r.holdout.aov).toBeCloseTo(5000, 6);
    expect(r.holdout.rpv).toBeCloseTo(100, 6);
    expect(r.decorated.rpv).toBeCloseTo(0.03 * 6000, 6);
    expect(r.orderLift).toBeCloseTo(0.5, 6);
    expect(r.rpvLift).toBeCloseTo(0.8, 6);
    expect(r.orderVerdict).toBe("better");
  });

  it("waits for enough orders and copes with rows from before orders were counted", () => {
    const r = upliftStats([{ day: "2026-12-01", group: "h", sessions: 500, atc: 20 }, { day: "2026-12-01", group: "d", sessions: 500, atc: 30 }]);
    expect(r.holdout).toMatchObject({ orders: 0, cr: 0, aov: 0, rpv: 0 });
    expect(r.orderVerdict).toBe("early");
    expect(r.rpvLift).toBeNull();
  });
});
