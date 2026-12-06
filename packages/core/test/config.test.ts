import { describe, expect, it } from "vitest";
import {
  compileForStorefront,
  createPack,
  defaultConfig,
  MAX_SNAPSHOT_BYTES,
  parseConfig,
  parseDraft,
  safeLink,
  type GlintfoxConfig,
  parseBoost,
} from "../src";

function sample(): GlintfoxConfig {
  const cfg = defaultConfig();
  cfg.enabled = true;
  cfg.packs = [createPack("christmas", "luxe"), createPack("halloween", "doodle")];
  cfg.activePackId = "christmas-luxe";
  return cfg;
}

describe("parseConfig", () => {
  it("storefront parser fills generic defaults for missing elements", () => {
    const cfg = parseConfig({ v: 1, enabled: true, packs: [{ id: "x", occasion: "easter" }] });
    expect(cfg.packs[0].elements.particles.shape).toBe("snow");
    expect(cfg.packs[0].elements.ribbon.on).toBe(false);
  });

  it("round-trips a valid config unchanged", () => {
    const cfg = sample();
    const warnings: string[] = [];
    expect(parseConfig(JSON.parse(JSON.stringify(cfg)), warnings)).toEqual(cfg);
    expect(warnings).toEqual([]);
  });

  it("accepts a JSON string", () => {
    expect(parseConfig(JSON.stringify(sample())).enabled).toBe(true);
  });

  it.each([undefined, null, 42, "not json {", [], "null"])("never throws and disables on garbage: %j", (input) => {
    const cfg = parseConfig(input);
    expect(cfg.enabled).toBe(false);
    expect(cfg.packs).toEqual([]);
  });

  it("clamps numbers and coerces numeric strings", () => {
    const raw: any = sample();
    raw.packs[0].elements.particles.density = 500;
    raw.packs[0].elements.particles.wind = -1e9;
    raw.packs[0].elements.particles.speed = "70";
    raw.packs[0].elements.particles.size = Number.NaN;
    const p = parseConfig(raw).packs[0].elements.particles;
    expect(p.density).toBe(100);
    expect(p.wind).toBe(-100);
    expect(p.speed).toBe(70);
    expect(p.size).toBe(45); // default
  });

  it("fills defaults for missing elements and fields", () => {
    const cfg = parseDraft({ v: 1, enabled: true, packs: [{ id: "x", occasion: "easter", style: "retro" }], activePackId: "x" });
    const pack = cfg.packs[0];
    expect(pack.palette.length).toBeGreaterThanOrEqual(2);
    expect(pack.elements.particles.shape).toBe("eggs");
    expect(pack.targeting.pages).toEqual(["all"]);
    expect(cfg.activePackId).toBe("x");
  });

  it("reads how garland and corners behave on scroll (packs saved before the option keep showing)", () => {
    const pack = (els: object) => parseDraft({ v: 1, packs: [{ id: "x", occasion: "christmas", style: "flat", elements: els }] }).packs[0].elements;
    expect(pack({}).header.scroll).toBe("stay");
    expect(pack({ corners: { on: true } }).corners.scroll).toBe("stay");
    const away = pack({ header: { scroll: "away" }, corners: { scroll: "away" } });
    expect([away.header.scroll, away.corners.scroll]).toEqual(["away", "away"]);
    expect(pack({ header: { scroll: "sideways" } }).header.scroll).toBe("stay");
  });

  it("falls back for unknown enums and reports warnings (admin)", () => {
    const warnings: string[] = [];
    const cfg = parseDraft({ v: 1, packs: [{ id: "a", occasion: "arbor-day", style: "baroque" }], perf: "turbo" }, warnings);
    expect(cfg.packs[0].occasion).toBe("christmas");
    expect(cfg.packs[0].style).toBe("flat");
    expect(cfg.perf).toBe("auto");
    expect(warnings.some((w) => w.includes("arbor-day"))).toBe(true);
  });

  it("storefront parsing accepts well-formed ids, rejects junk and maps renamed styles", () => {
    const cfg = parseConfig({ v: 1, packs: [
      { id: "a", occasion: "arbor-day", style: "classy" },
      { id: "b", occasion: "<script>", style: "realistic" },
      { id: "c", occasion: 42, style: "Not A Style" },
    ] });
    expect(cfg.packs.map((p) => [p.occasion, p.style])).toEqual([["arbor-day", "luxe"], ["christmas", "classic"], ["christmas", "flat"]]);
  });

  it("normalises palettes and rejects invalid colors", () => {
    const raw: any = sample();
    raw.packs[0].palette = ["#ABC", "red", "#112233", "javascript:alert(1)"];
    const palette = parseConfig(raw).packs[0].palette;
    // Only 2 valid entries → kept
    expect(palette).toEqual(["#aabbcc", "#112233"]);
    raw.packs[0].palette = ["#fff"];
    expect(parseDraft(raw).packs[0].palette).toEqual(["#b3202a", "#1f6b3a", "#e6c068", "#ffffff"]); // occasion palette
    raw.packs[0].occasion = "winter";
    expect(parseDraft(raw).packs[0].palette[0]).toBe("#2f5d8a");
    expect(parseConfig(raw).packs[0].palette.length).toBeGreaterThan(1); // storefront: generic fallback
  });

  it("drops packs without ids and de-duplicates ids", () => {
    const cfg = parseConfig({ v: 1, packs: [{ occasion: "winter" }, { id: "a" }, { id: "a", occasion: "summer" }] });
    expect(cfg.packs.map((p) => p.id)).toEqual(["a"]);
  });

  it("rejects unsafe URLs", () => {
    const raw: any = sample();
    raw.packs[0].elements.particles.image = "javascript:alert(1)";
    raw.packs[0].elements.corners.image = "http://insecure.example/x.png";
    raw.packs[0].elements.ribbon.link = "javascript:alert(1)";
    const el = parseConfig(raw).packs[0].elements;
    expect(el.particles.image).toBe("");
    expect(el.corners.image).toBe("");
    expect(el.ribbon.link).toBe("");
    expect(safeLink("/collections/sale")).toBe("/collections/sale");
    expect(safeLink("//evil.example")).toBe("");
    expect(safeLink("https://shop.example/sale")).toBe("https://shop.example/sale");
  });

  it("strips control characters and limits text length", () => {
    const raw: any = sample();
    raw.packs[0].elements.ribbon.text = "Sale\u0000\u0007 now" + "!".repeat(500);
    raw.packs[0].elements.ribbon.code = " SAVE 20 ";
    const r = parseConfig(raw).packs[0].elements.ribbon;
    expect(r.text.startsWith("Sale now")).toBe(true);
    expect(r.text.length).toBeLessThanOrEqual(80);
    expect(r.code).toBe("SAVE20");
  });

  it("drops schedule entries with bad ranges, unknown packs, and fixes bad timezones", () => {
    const raw: any = sample();
    raw.schedule = [
      { id: "ok", packId: "christmas-luxe", start: "2026-12-01T00:00", end: "2026-12-27T00:00", tz: "Europe/Berlin" },
      { id: "backwards", packId: "christmas-luxe", start: "2026-12-27T00:00", end: "2026-12-01T00:00", tz: "UTC" },
      { id: "orphan", packId: "nope", start: "2026-12-01T00:00", end: "2026-12-27T00:00", tz: "UTC" },
      { id: "badtz", packId: "christmas-luxe", start: "2026-12-01T00:00", end: "2026-12-27T00:00", tz: "Mars/Olympus", countries: ["us", "GB", "USA", 3] },
    ];
    const s = parseConfig(raw).schedule;
    expect(s.map((e) => e.id)).toEqual(["ok", "badtz"]);
    expect(s[1].tz).toBe("UTC");
    expect(s[1].countries).toEqual(["US", "GB"]);
    expect(s[0].repeat).toBe("none");
  });

  it("clears an active pack id that does not exist", () => {
    expect(parseConfig({ ...sample(), activePackId: "ghost" }).activePackId).toBeNull();
  });
});

describe("compileForStorefront", () => {
  const now = Date.parse("2026-12-03T12:00:00Z");

  it("drops unused packs, expired entries and admin-only badge rules", () => {
    const cfg = sample();
    cfg.packs.push(createPack("summer", "flat"));
    cfg.schedule = [
      { id: "past", packId: "summer-flat", start: "2026-06-01T00:00", end: "2026-07-01T00:00", tz: "UTC", countries: [], repeat: "none", priority: 0 },
      { id: "next", packId: "halloween-doodle", start: "2027-10-15T00:00", end: "2027-11-01T00:00", tz: "UTC", countries: [], repeat: "none", priority: 0 },
    ];
    cfg.packs[0].elements.badges.rule = { mode: "tag", value: "holiday" };
    cfg.packs[0].elements.badges.items = { "red-scarf": "-30%" };
    const out = compileForStorefront(cfg, { plan: "growth", planExpiresAt: 0, now });
    expect(out.schedule.map((e) => e.id)).toEqual(["next"]);
    expect(out.packs.map((p) => p.id).sort()).toEqual(["christmas-luxe", "halloween-doodle"]);
    expect(out.packs[0].elements.badges.rule.value).toBe("");
    expect(out.packs[0].elements.badges.items).toEqual({ "red-scarf": "-30%" });
  });

  it("applies plan limits (free → flat/doodle, no schedule; credit stays off)", () => {
    const cfg = sample();
    cfg.poweredBy = false;
    cfg.schedule = [{ id: "e", packId: "halloween-doodle", start: "2027-10-15T00:00", end: "2027-11-01T00:00", tz: "UTC", countries: [], repeat: "none", priority: 0 }];
    const out = compileForStorefront(cfg, { plan: "free", planExpiresAt: 0, now });
    expect(out.schedule).toEqual([]);
    expect(out.poweredBy).toBe(false);
    expect(out.packs).toHaveLength(1);
    expect(out.packs[0].style).toBe("flat");
  });

  it("keeps the snapshot under the size cap by trimming badge items", () => {
    const cfg = sample();
    const items: Record<string, string> = {};
    for (let i = 0; i < 250; i++) items[`product-handle-that-is-rather-long-${i}-${"x".repeat(180)}`] = "Holiday Pick";
    cfg.packs[0].elements.badges.items = items;
    const out = compileForStorefront(cfg, { plan: "growth", planExpiresAt: 0, now });
    expect(new TextEncoder().encode(JSON.stringify(out)).length).toBeLessThanOrEqual(MAX_SNAPSHOT_BYTES);
    expect(Object.keys(out.packs[0].elements.badges.items).length).toBeGreaterThan(0);
  });

  it("output re-parses to itself (storefront sees exactly what was published)", () => {
    const out = compileForStorefront(sample(), { plan: "holiday", planExpiresAt: now + 864e5, now });
    const json = JSON.parse(JSON.stringify(out));
    // The storefront core parses everything except boosters and southern patches,
    // which the booster chunk and storefront read from the raw snapshot.
    const { boost, south, ...rest } = out;
    expect(parseConfig(json)).toEqual(rest);
    expect(boost).toBeUndefined(); // nothing on → not published
    const cfg = sample();
    cfg.boost = { ...parseBoost({}), freeShip: { on: true, threshold: 40, gift: 0, giftText: "" } };
    const withBoost = compileForStorefront(cfg, { plan: "growth", planExpiresAt: now + 864e5, now });
    expect(parseBoost(JSON.parse(JSON.stringify(withBoost.boost)))).toEqual(withBoost.boost);
    expect(json.south).toEqual(south);
  });
});

describe("plan ids", () => {
  it("snapshots from the first price list map to today's plans", () => {
    expect(parseConfig({ ...defaultConfig(), plan: "season" }).plan).toBe("holiday");
    expect(parseConfig({ ...defaultConfig(), plan: "pro" }).plan).toBe("growth");
    expect(parseConfig({ ...defaultConfig(), plan: "decor" }).plan).toBe("decor");
    expect(parseConfig({ ...defaultConfig(), plan: "constructor" }).plan).toBe("free");
  });
});

describe("cartoon packs", () => {
  it("start with a pun on the ribbon", () => {
    expect(createPack("easter", "cartoon").elements.ribbon.text).toMatch(/bunny/i);
    expect(createPack("easter", "flat").elements.ribbon.text).toBe("Happy Easter");
    expect(createPack("easter", "cartoon").name).toBe("Easter · Funny / Cartoon");
  });
});
