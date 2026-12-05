import { describe, expect, it } from "vitest";
import {
  buildYearQueue,
  collectionOf,
  COLLECTION_META,
  COLLECTIONS,
  easter,
  fathersDay,
  mothersDay,
  OCCASION_META,
  OCCASIONS,
  createPack,
  defaultConfig,
  entryWindow,
  findOverlaps,
  isEntryActive,
  occasionWindow,
  resolveActivePack,
  thanksgiving,
  upcomingOccurrences,
  utcToWall,
  wallToUtc,
  type GlintfoxConfig,
  type ScheduleEntry,
} from "../src";

const T = (iso: string) => Date.parse(iso);

function entry(p: Partial<ScheduleEntry>): ScheduleEntry {
  return { id: "e", packId: "christmas-flat", start: "2026-12-01T00:00", end: "2026-12-27T00:00", tz: "UTC", countries: [], repeat: "none", priority: 0, ...p };
}

function config(schedule: ScheduleEntry[], activePackId: string | null = null): GlintfoxConfig {
  return {
    ...defaultConfig(),
    enabled: true,
    activePackId,
    packs: [createPack("christmas", "flat"), createPack("winter", "flat"), createPack("diwali", "flat"), createPack("black-friday", "flat")],
    schedule,
  };
}

describe("wallToUtc", () => {
  it("converts fixed-offset and DST zones", () => {
    expect(wallToUtc("2026-12-01T00:00", "UTC")).toBe(T("2026-12-01T00:00:00Z"));
    expect(wallToUtc("2026-12-01T00:00", "America/New_York")).toBe(T("2026-12-01T05:00:00Z"));
    expect(wallToUtc("2026-07-01T00:00", "America/New_York")).toBe(T("2026-07-01T04:00:00Z"));
    expect(wallToUtc("2026-12-01T00:00", "Asia/Kolkata")).toBe(T("2026-11-30T18:30:00Z"));
    expect(wallToUtc("2026-12-01T00:00", "Pacific/Chatham")).toBe(T("2026-11-30T10:15:00Z"));
  });

  it("resolves the spring-forward gap forward and the fall-back overlap to the first occurrence", () => {
    // New York: 2026-03-08 02:00 → 03:00
    expect(wallToUtc("2026-03-08T02:30", "America/New_York")).toBe(T("2026-03-08T07:30:00Z"));
    // New York: 2026-11-01 02:00 → 01:00 (01:30 happens twice; first is EDT)
    expect(wallToUtc("2026-11-01T01:30", "America/New_York")).toBe(T("2026-11-01T05:30:00Z"));
  });

  it("round-trips with utcToWall", () => {
    const t = T("2026-10-10T15:45:00Z");
    for (const tz of ["UTC", "Europe/London", "Australia/Sydney", "America/Los_Angeles"]) {
      expect(wallToUtc(utcToWall(t, tz), tz)).toBe(t);
    }
  });
});

describe("entry windows", () => {
  it("one-off entries respect their timezone", () => {
    const e = entry({ tz: "Australia/Sydney" });
    expect(isEntryActive(e, T("2026-11-30T13:30:00Z"))).toBe(true); // 00:30 Dec 1 in Sydney
    expect(isEntryActive(e, T("2026-11-30T12:00:00Z"))).toBe(false);
  });

  it("end is exclusive", () => {
    const e = entry({});
    expect(isEntryActive(e, T("2026-12-26T23:59:59Z"))).toBe(true);
    expect(isEntryActive(e, T("2026-12-27T00:00:00Z"))).toBe(false);
  });

  it("yearly entries repeat, including windows that cross New Year", () => {
    const ny = entry({ start: "2024-12-28T00:00", end: "2025-01-03T00:00", repeat: "yearly" });
    expect(isEntryActive(ny, T("2026-12-31T12:00:00Z"))).toBe(true);
    expect(isEntryActive(ny, T("2027-01-02T12:00:00Z"))).toBe(true);
    expect(isEntryActive(ny, T("2027-01-04T12:00:00Z"))).toBe(false);
    expect(entryWindow(ny, T("2027-06-01T00:00:00Z")).start).toBe(T("2027-12-28T00:00:00Z"));
  });

  it("'local' entries use the runtime clock", () => {
    const e = entry({ tz: "local", start: "2026-12-31T00:00", end: "2027-01-01T00:00" });
    const midday = new Date(2026, 11, 31, 12).getTime();
    expect(isEntryActive(e, midday)).toBe(true);
  });
});

describe("resolveActivePack", () => {
  const dec10 = T("2026-12-10T12:00:00Z");

  it("returns null when disabled", () => {
    expect(resolveActivePack({ ...config([entry({})]), enabled: false }, dec10)).toBeNull();
  });

  it("falls back to the manual pack when nothing is scheduled", () => {
    const r = resolveActivePack(config([], "winter-flat"), dec10);
    expect(r?.pack.id).toBe("winter-flat");
    expect(r?.source).toBe("manual");
  });

  it("schedule beats the manual pack and reports when it ends", () => {
    const r = resolveActivePack(config([entry({})], "winter-flat"), dec10);
    expect(r?.pack.id).toBe("christmas-flat");
    expect(r?.source).toBe("schedule");
    expect(r?.until).toBe(T("2026-12-27T00:00:00Z"));
  });

  it("higher priority wins overlaps", () => {
    const r = resolveActivePack(
      config([entry({ id: "w", packId: "winter-flat", start: "2026-11-01T00:00", end: "2027-03-01T00:00", priority: 0 }), entry({ id: "c", priority: 10 })]),
      dec10,
    );
    expect(r?.pack.id).toBe("christmas-flat");
  });

  it("with equal priority the most recently started entry wins", () => {
    const r = resolveActivePack(
      config([entry({ id: "c" }), entry({ id: "w", packId: "winter-flat", start: "2026-12-05T00:00", end: "2026-12-20T00:00" })]),
      dec10,
    );
    expect(r?.pack.id).toBe("winter-flat");
  });

  it("geo-targeted entries win for matching countries and are invisible elsewhere", () => {
    const cfg = config([entry({ id: "global" }), entry({ id: "in", packId: "diwali-flat", countries: ["IN"] })]);
    expect(resolveActivePack(cfg, dec10, "IN")?.pack.id).toBe("diwali-flat");
    expect(resolveActivePack(cfg, dec10, "in")?.pack.id).toBe("diwali-flat");
    expect(resolveActivePack(cfg, dec10, "US")?.pack.id).toBe("christmas-flat");
    expect(resolveActivePack(cfg, dec10, "")?.pack.id).toBe("christmas-flat");
  });

  it("ignores entries pointing at missing packs", () => {
    expect(resolveActivePack(config([entry({ packId: "gone" })]), dec10)).toBeNull();
  });
});

describe("occasion calendar", () => {
  it("computes Thanksgiving / Black Friday / Cyber Monday", () => {
    expect(thanksgiving(2026)).toBe(26);
    expect(thanksgiving(2027)).toBe(25);
    expect(occasionWindow("black-friday", 2026)).toEqual({ start: "2026-11-20T00:00", end: "2026-11-30T00:00" });
    expect(occasionWindow("cyber-monday", 2026)).toEqual({ start: "2026-11-30T00:00", end: "2026-12-01T00:00" });
  });

  it("handles moving holidays and windows that cross a year", () => {
    expect(occasionWindow("easter", 2027)?.start).toBe("2027-03-14T00:00");
    expect(occasionWindow("new-year", 2027)).toEqual({ start: "2026-12-27T00:00", end: "2027-01-03T00:00" });
    expect(occasionWindow("diwali", 2099)).toBeNull();
    expect(occasionWindow("flash-sale", 2027)).toBeNull();
  });

  it("queues a full year in order: Halloween → Black Friday → Christmas → New Year", () => {
    const now = T("2026-10-01T00:00:00Z");
    const q = buildYearQueue({
      now,
      tz: "America/New_York",
      occasions: ["new-year", "christmas", "black-friday", "halloween", "cyber-monday"],
      packFor: (o) => `${o}-flat`,
    });
    expect(q.map((e) => e.packId)).toEqual(["halloween-flat", "black-friday-flat", "cyber-monday-flat", "christmas-flat", "new-year-flat"]);
    expect(q.find((e) => e.packId === "new-year-flat")?.tz).toBe("local");
    expect(q.find((e) => e.packId === "black-friday-flat")?.priority).toBeGreaterThan(q.find((e) => e.packId === "halloween-flat")!.priority);
  });

  it("skips occasions already over and picks next year's", () => {
    const q = buildYearQueue({ now: T("2026-12-03T00:00:00Z"), tz: "UTC", occasions: ["halloween"], packFor: () => "h" });
    expect(q[0].start).toBe("2027-10-01T00:00");
  });

  it("Black Friday interrupts Autumn-like seasons when queued together", () => {
    const now = T("2026-11-24T00:00:00Z");
    const entries = [
      entry({ id: "season", packId: "winter-flat", start: "2026-11-01T00:00", end: "2027-03-01T00:00", priority: 0 }),
      ...buildYearQueue({ now, tz: "UTC", occasions: ["black-friday"], packFor: () => "black-friday-flat" }),
    ];
    expect(resolveActivePack(config(entries), now)?.pack.id).toBe("black-friday-flat");
  });
});

describe("admin helpers", () => {
  it("lists upcoming occurrences soonest first and flags equal-priority overlaps", () => {
    const now = T("2026-11-01T00:00:00Z");
    const s = [entry({ id: "b", start: "2026-12-05T00:00", end: "2026-12-10T00:00" }), entry({ id: "a" }), entry({ id: "old", start: "2026-01-01T00:00", end: "2026-02-01T00:00" })];
    expect(upcomingOccurrences(s, now).map((o) => o.entry.id)).toEqual(["a", "b"]);
    expect(findOverlaps(s, now).map(([x, y]) => [x.id, y.id])).toEqual([["a", "b"]]);
  });

  it("does not flag overlaps for disjoint countries", () => {
    const now = T("2026-11-01T00:00:00Z");
    const s = [entry({ id: "a", countries: ["US"] }), entry({ id: "b", countries: ["IN"] })];
    expect(findOverlaps(s, now)).toEqual([]);
  });
});

describe("collections and country dates", () => {
  it("every occasion belongs to exactly one collection", () => {
    for (const o of OCCASIONS) {
      const owners = COLLECTIONS.filter((c) => COLLECTION_META[c].occasions.includes(o));
      expect(owners, o).toHaveLength(1);
      expect(collectionOf(o)).toBe(owners[0]);
    }
  });

  it("computes Easter for any year", () => {
    expect(easter(2026)).toEqual([2026, 4, 5]);
    expect(easter(2027)).toEqual([2027, 3, 28]);
    expect(easter(2035)).toEqual([2035, 3, 25]);
    expect(easter(2038)).toEqual([2038, 4, 25]);
  });

  it("dates Mother's Day by country", () => {
    expect(mothersDay(2027, "US")).toEqual([2027, 5, 9]);
    expect(mothersDay(2027, "GB")).toEqual([2027, 3, 7]); // Mothering Sunday, 3 weeks before Easter
    expect(mothersDay(2027, "ES")).toEqual([2027, 5, 2]);
    expect(mothersDay(2027, "FR")).toEqual([2027, 5, 30]);
    expect(mothersDay(2027, "MX")).toEqual([2027, 5, 10]);
    expect(mothersDay(2027)).toEqual([2027, 5, 9]);
  });

  it("dates Father's Day by country", () => {
    expect(fathersDay(2027, "US")).toEqual([2027, 6, 20]);
    expect(fathersDay(2027, "GB")).toEqual([2027, 6, 20]);
    expect(fathersDay(2027, "ES")).toEqual([2027, 3, 19]);
    expect(fathersDay(2027, "IT")).toEqual([2027, 3, 19]);
    expect(fathersDay(2027, "DE")).toEqual([2027, 5, 6]); // Ascension Day
    expect(fathersDay(2027, "AU")).toEqual([2027, 9, 5]);
  });

  it("shows Mother's Day for the two weeks before the day", () => {
    expect(occasionWindow("mothers-day", 2027, "US")).toEqual({ start: "2027-04-25T00:00", end: "2027-05-10T00:00" });
    expect(occasionWindow("mothers-day", 2027, "GB")).toEqual({ start: "2027-02-21T00:00", end: "2027-03-08T00:00" });
  });

  it("queues all five US patriotic holidays", () => {
    const q = buildYearQueue({ now: T("2027-01-01T00:00:00Z"), tz: "America/New_York", occasions: ["usa"], packFor: () => "usa-flat" });
    expect(q.map((e) => e.id.replace(/^q-usa-|-2027$/g, ""))).toEqual(["presidents-day", "memorial-day", "july-4", "labor-day", "veterans-day"]);
    expect(q[0]).toMatchObject({ start: "2027-02-08T00:00", end: "2027-02-16T00:00" }); // Presidents' Day: Feb 15
    expect(q[1]).toMatchObject({ start: "2027-05-24T00:00", end: "2027-06-01T00:00" }); // Memorial Day: May 31
  });

  it("queues Mother's Day on the home country's date, or per market with Pro", () => {
    const now = T("2027-01-01T00:00:00Z");
    const home = buildYearQueue({ now, tz: "UTC", occasions: ["mothers-day"], country: "GB", packFor: () => "m" });
    expect(home).toHaveLength(1);
    expect(home[0]).toMatchObject({ start: "2027-02-21T00:00", countries: [] });
    const markets = buildYearQueue({ now, tz: "UTC", occasions: ["mothers-day"], country: "US", markets: ["GB", "DE", "IE"], packFor: () => "m" });
    expect(markets.map((e) => [e.start.slice(0, 10), e.countries])).toEqual([
      ["2027-02-21", ["GB", "IE"]],
      ["2027-04-25", ["DE", "US"]],
    ]);
  });

  it("holidays interrupt seasons and sales interrupt holidays", () => {
    expect(OCCASION_META.easter.priority).toBeGreaterThan(OCCASION_META.spring.priority);
    expect(OCCASION_META.usa.priority).toBeGreaterThan(OCCASION_META.summer.priority);
    expect(OCCASION_META["back-to-school"].priority).toBeGreaterThan(OCCASION_META.summer.priority);
    expect(OCCASION_META["boxing-day"].priority).toBeGreaterThan(OCCASION_META["winter-holidays"].priority);
  });

  it("Winter Holidays runs from the day after US Thanksgiving to early January", () => {
    expect(occasionWindow("winter-holidays", 2026)).toEqual({ start: "2026-11-27T00:00", end: "2027-01-07T00:00" });
  });
});
