import { describe, expect, it } from "vitest";
import { newTestId, normCdf, parseBoost, upliftStats } from "../src";

const rows = (h: [number, number], d: [number, number], days = 14) =>
  Array.from({ length: days }, (_, i) => [
    { day: `2026-12-${String(i + 1).padStart(2, "0")}`, group: "h", sessions: h[0] / days, atc: h[1] / days },
    { day: `2026-12-${String(i + 1).padStart(2, "0")}`, group: "d", sessions: d[0] / days, atc: d[1] / days },
  ]).flat();

describe("upliftStats", () => {
  it("normal CDF is accurate", () => {
    expect(normCdf(0)).toBeCloseTo(0.5, 6);
    expect(normCdf(1.96)).toBeCloseTo(0.975, 3);
    expect(normCdf(-1.96)).toBeCloseTo(0.025, 3);
  });

  it("says nothing with too little data", () => {
    expect(upliftStats(rows([140, 7], [560, 40])).verdict).toBe("early");
    expect(upliftStats([]).verdict).toBe("early");
    expect(upliftStats([]).lift).toBeNull();
  });

  it("detects a real difference", () => {
    const r = upliftStats(rows([2800, 140], [11200, 700]));
    expect(r.holdout.rate).toBeCloseTo(0.05);
    expect(r.decorated.rate).toBeCloseTo(0.0625);
    expect(r.lift).toBeCloseTo(0.25);
    expect(r.p).toBeLessThan(0.05);
    expect(r.verdict).toBe("better");
    expect(r.ci[0]).toBeGreaterThan(0);
  });

  it("does not call noise a win", () => {
    const r = upliftStats(rows([1400, 70], [5600, 290]));
    expect(r.verdict).toBe("no-difference");
    expect(r.ci[0]).toBeLessThan(0);
  });

  it("caps add-to-carts at sessions (bad input cannot exceed 100 %)", () => {
    expect(upliftStats([{ day: "2026-12-01", group: "h", sessions: 10, atc: 50 }]).holdout.rate).toBe(1);
  });

  it("new test ids are valid boost ids", () => {
    const id = newTestId();
    expect(parseBoost({ uplift: { on: true, id } }).uplift.id).toBe(id);
  });
});

describe("parseBoost", () => {
  it("sanitises everything", () => {
    const b = parseBoost({
      freeShip: { on: true, threshold: "-5" },
      catch: { on: true, code: " SAVE 10 <b>", text: "<script>x</script>" },
      advent: { on: true, start: "2026-13-40", days: 99 },
      deadlines: { on: true, items: [{ date: "2026-12-20", countries: ["us", "USA", "us", 1] }, { date: "soon" }] },
      uplift: { on: true, holdout: 90, id: "Bad Id!" },
      currency: "eur",
    });
    expect(b.freeShip.threshold).toBe(1);
    expect(b.catch.code).toBe("SAVE10b");
    expect(b.catch.text).not.toMatch(/[<>]/);
    expect(b.advent.on).toBe(false); // invalid start date
    expect(b.advent.days).toBe(31);
    expect(b.deadlines.items).toEqual([{ date: "2026-12-20", countries: ["US"], text: "" }]);
    expect(b.uplift.holdout).toBe(50);
    expect(b.uplift.id).toBe("");
    expect(b.currency).toBe("USD");
  });

  it("turns catch-a-deal off without a code", () => {
    expect(parseBoost({ catch: { on: true, code: "  " } }).catch.on).toBe(false);
  });
});

import { adventToday, applySouth, createPack, deadlineFor, defaultConfig, enforcePlan, planIssues, southPatch, southPatches } from "../src";

describe("boosters", () => {
  const tz = "Europe/Berlin";
  it("advent door follows the shop's day, -1 outside", () => {
    const a = { ...parseBoost({}).advent, on: true, start: "2026-12-01", days: 24 };
    expect(adventToday(a, tz, Date.parse("2026-12-01T00:30:00+01:00"))).toBe(0);
    expect(adventToday(a, tz, Date.parse("2026-11-30T23:30:00+01:00"))).toBe(-1);
    expect(adventToday(a, tz, Date.parse("2026-12-24T12:00:00+01:00"))).toBe(23);
    expect(adventToday(a, tz, Date.parse("2026-12-25T12:00:00+01:00"))).toBe(-1);
  });

  it("deadline: own country first, then the general one, never a passed date", () => {
    const d = parseBoost({ deadlines: { on: true, items: [{ countries: ["US"], date: "2026-12-18" }, { countries: [], date: "2026-12-15" }, { countries: ["GB"], date: "2026-12-01" }] } }).deadlines;
    const now = Date.parse("2026-12-05T12:00:00Z");
    expect(deadlineFor(d, "US", "UTC", now)?.date).toBe("2026-12-18");
    expect(deadlineFor(d, "GB", "UTC", now)?.date).toBe("2026-12-15"); // GB's own date has passed
    expect(deadlineFor(d, "FR", "UTC", now)?.date).toBe("2026-12-15");
    expect(deadlineFor(d, "FR", "UTC", Date.parse("2026-12-16T12:00:00Z"))).toBeNull();
  });

  it("southern seasons swap winter↔summer and take the snow out of Christmas", () => {
    const winter = createPack("winter", "flat");
    const p = southPatch(winter)!;
    expect(p.o).toBe("summer");
    const flipped = applySouth(winter, p);
    expect(flipped.occasion).toBe("summer");
    expect(flipped.elements.particles.shape).not.toBe(winter.elements.particles.shape);
    const xmas = createPack("christmas", "classic");
    if (xmas.elements.particles.shape === "snow") expect(applySouth(xmas, southPatch(xmas)!).elements.particles.shape).toBe("stars");
    expect(southPatch(createPack("halloween", "flat"))).toBeNull();
  });

  it("southern patches keep the merchant's own colours", () => {
    const winter = createPack("winter", "flat");
    winter.palette = ["#123456", "#654321"];
    expect(southPatch(winter)!.p).toBeUndefined();
    expect(southPatches({ packs: [winter], boost: parseBoost({ south: false }) })).toBeUndefined();
    expect(Object.keys(southPatches({ packs: [winter], boost: parseBoost({ south: true }) })!)).toEqual([winter.id]);
  });

  it("plans gate boosters and the impact test", () => {
    const cfg = defaultConfig();
    cfg.boost = parseBoost({ freeShip: { on: true }, uplift: { on: true, id: "a1" } });
    expect(enforcePlan(cfg, "free").boost?.freeShip.on).toBe(false);
    expect(enforcePlan(cfg, "decor").boost?.freeShip.on).toBe(false);
    expect(enforcePlan(cfg, "decor").boost?.uplift.on).toBe(false);
    expect(enforcePlan(cfg, "growth").boost?.uplift.on).toBe(true);
    expect(planIssues(cfg, "free").map((i) => i.k)).toEqual(expect.arrayContaining(["boosters", "uplift"]));
  });
});
