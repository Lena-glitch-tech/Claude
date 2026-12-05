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
