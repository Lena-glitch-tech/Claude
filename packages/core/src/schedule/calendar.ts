/**
 * Occasion date windows and the "queue my whole year" template.
 *
 * Easter (and everything tied to it) is computed. Lunar New Year,
 * Ramadan/Eid, Diwali and Hanukkah come from tables: Islamic dates depend on
 * moon sighting and Diwali on regional calendars, so those are approximate
 * (±1 day). Mother's Day and Father's Day depend on the country. Merchants
 * can adjust any entry.
 */
import { OCCASION_META } from "../occasions";
import type { Occasion, ScheduleEntry } from "../types";
import { formatWall, wallToUtc } from "./tz";

type MD = [month: number, day: number];
type YMD = [number, number, number];

const LUNAR_NEW_YEAR: Record<number, MD> = { 2026: [2, 17], 2027: [2, 6], 2028: [1, 26], 2029: [2, 13], 2030: [2, 3], 2031: [1, 23], 2032: [2, 11] };
/** [Ramadan start, Eid al-Fitr] — approximate. */
const RAMADAN: Record<number, [MD, MD]> = {
  2026: [[2, 18], [3, 20]],
  2027: [[2, 8], [3, 10]],
  2028: [[1, 28], [2, 27]],
  2029: [[1, 16], [2, 15]],
  2030: [[1, 6], [2, 5]],
  2031: [[12, 26], [1, 24]], // Ramadan 2031 begins late Dec 2030 → handled as crossing year
};
/** Diwali (Lakshmi Puja) — approximate. */
const DIWALI: Record<number, MD> = { 2026: [11, 8], 2027: [10, 29], 2028: [10, 17], 2029: [11, 5], 2030: [10, 26], 2031: [11, 14], 2032: [11, 2] };
/** Hanukkah: the evening of the first candle. */
const HANUKKAH: Record<number, MD> = { 2026: [12, 4], 2027: [12, 24], 2028: [12, 12], 2029: [12, 1], 2030: [12, 20], 2031: [12, 9], 2032: [11, 27] };

export const TABLE_YEARS = { from: 2026, to: 2030 } as const;

function addDays(y: number, m: number, d: number, n: number): YMD {
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()];
}
const plus = (a: YMD, n: number) => addDays(a[0], a[1], a[2], n);

/** Day of month of the `n`th `dow` (0 = Sunday) in a month; n = -1 means the last one. */
export function nthWeekday(year: number, month: number, dow: number, n: number): number {
  if (n < 0) {
    const last = new Date(Date.UTC(year, month, 0));
    return last.getUTCDate() - ((last.getUTCDay() - dow + 7) % 7);
  }
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay();
  return 1 + ((dow - first + 7) % 7) + (n - 1) * 7;
}

/** US Thanksgiving: fourth Thursday of November. */
export function thanksgiving(year: number): number {
  return nthWeekday(year, 11, 4, 4);
}

/** Western (Gregorian) Easter Sunday — Meeus/Jones/Butcher. */
export function easter(year: number): YMD {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const h = (19 * a + b - Math.floor(b / 4) - Math.floor((8 * b + 13) / 25) + 15) % 30;
  const l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return [year, month, day];
}

const sunday = (y: number, m: number, n: number): YMD => [y, m, nthWeekday(y, m, 0, n)];

/**
 * Mother's Day by country (ISO 3166-1 alpha-2). The second Sunday of May
 * (US, Canada, Australia, Germany, Italy, Japan, …) is the default.
 */
export function mothersDay(year: number, country = ""): YMD {
  switch (country.toUpperCase()) {
    case "GB": case "IE": case "NG":
      return plus(easter(year), -21); // Mothering Sunday: fourth Sunday of Lent
    case "ES": case "PT": case "HU": case "LT": case "RO":
      return sunday(year, 5, 1);
    case "FR": case "MA": case "DZ": case "TN": case "SE": case "DO": {
      // Last Sunday of May; France moves it a week when it falls on Pentecost.
      const last = sunday(year, 5, -1);
      const pentecost = plus(easter(year), 49);
      return country.toUpperCase() !== "SE" && last.join() === pentecost.join() ? sunday(year, 6, 1) : last;
    }
    case "MX": case "GT": case "SV": case "QA": case "IN_MX":
      return [year, 5, 10];
    case "PL":
      return [year, 5, 26];
    case "NO":
      return sunday(year, 2, 2);
    case "EG": case "AE": case "SA": case "JO": case "LB": case "SY": case "IQ": case "KW": case "OM": case "BH": case "PS":
      return [year, 3, 21];
    case "AR":
      return sunday(year, 10, 3);
    case "TH":
      return [year, 8, 12];
    case "KR":
      return [year, 5, 8];
    default:
      return sunday(year, 5, 2);
  }
}

/**
 * Father's Day by country. The third Sunday of June (US, UK, France, Canada,
 * Ireland, Netherlands, Japan, India, …) is the default.
 */
export function fathersDay(year: number, country = ""): YMD {
  switch (country.toUpperCase()) {
    case "ES": case "IT": case "PT": case "HR": case "BO": case "HN": case "LI":
      return [year, 3, 19]; // St Joseph's Day
    case "DE":
      return plus(easter(year), 39); // Ascension Day
    case "AU": case "NZ": case "FJ": case "PG":
      return sunday(year, 9, 1);
    case "SE": case "NO": case "FI": case "EE": case "IS":
      return sunday(year, 11, 2);
    case "DK":
      return [year, 6, 5];
    case "BE": case "AT":
      return sunday(year, 6, 2);
    case "BR":
      return sunday(year, 8, 2);
    case "TH":
      return [year, 12, 5];
    case "KR":
      return [year, 5, 8];
    case "PL":
      return [year, 6, 23];
    default:
      return sunday(year, 6, 3);
  }
}

export interface DateWindow {
  /** Wall-clock "YYYY-MM-DDTHH:mm" */
  start: string;
  end: string;
  /** Set when an occasion has several windows a year, e.g. "memorial-day". */
  key?: string;
  label?: string;
}

const w = (a: YMD, b: YMD, key?: string, label?: string): DateWindow => {
  const out: DateWindow = {
    start: formatWall({ y: a[0], mo: a[1], d: a[2], h: 0, mi: 0 }),
    end: formatWall({ y: b[0], mo: b[1], d: b[2], h: 0, mi: 0 }),
  };
  if (key) {
    out.key = key;
    out.label = label;
  }
  return out;
};

/** The two weeks leading up to a day, through the day itself. */
const runUp = (day: YMD, key?: string, label?: string) => w(plus(day, -14), plus(day, 1), key, label);
/** The week before a Monday holiday and the day itself (the sale weekend). */
const week = (day: YMD, key: string, label: string) => w(plus(day, -7), plus(day, 1), key, label);

/**
 * Every decoration window for an occasion whose main day falls in `year`
 * (ends are exclusive, at midnight). Empty when there is no date data or the
 * occasion is merchant-specific (flash sale, clearance…). `country` picks the
 * local date for Mother's Day and Father's Day.
 */
export function occasionWindows(occasion: Occasion, year: number, country = ""): DateWindow[] {
  const one = (x: DateWindow | null) => (x ? [x] : []);
  switch (occasion) {
    case "winter-holidays":
      // Late November (the day after US Thanksgiving) to early January.
      return [w([year, 11, thanksgiving(year) + 1], [year + 1, 1, 7])];
    case "christmas":
      return [w([year, 12, 1], [year, 12, 27])];
    case "hanukkah": {
      const h = HANUKKAH[year];
      return h ? [w(addDays(year, h[0], h[1], -5), addDays(year, h[0], h[1], 9))] : [];
    }
    case "new-year":
      return [w([year - 1, 12, 27], [year, 1, 3])];
    case "winter":
      return [w([year, 1, 7], [year, 3, 1])];
    case "valentines":
      return [w([year, 2, 1], [year, 2, 15])];
    case "st-patricks":
      return [w([year, 3, 10], [year, 3, 18])];
    case "spring":
      return [w([year, 3, 1], [year, 5, 1])];
    case "easter": {
      const e = easter(year);
      return [w(plus(e, -14), plus(e, 2))];
    }
    case "mothers-day":
      return [runUp(mothersDay(year, country))];
    case "fathers-day":
      return [runUp(fathersDay(year, country))];
    case "graduation":
      return [w([year, 5, 1], [year, 7, 1])];
    case "usa":
      return [
        week([year, 2, nthWeekday(year, 2, 1, 3)], "presidents-day", "Presidents' Day"),
        week([year, 5, nthWeekday(year, 5, 1, -1)], "memorial-day", "Memorial Day"),
        w([year, 6, 27], [year, 7, 5], "july-4", "4th of July"),
        week([year, 9, nthWeekday(year, 9, 1, 1)], "labor-day", "Labor Day"),
        w([year, 11, 4], [year, 11, 12], "veterans-day", "Veterans Day"),
      ];
    case "summer":
      return [w([year, 6, 1], [year, 9, 1])];
    case "back-to-school":
      return [w([year, 8, 1], [year, 9, 10])];
    case "autumn":
      return [w([year, 9, 22], [year, 10, 1])];
    case "halloween":
      return [w([year, 10, 1], [year, 11, 1])];
    case "thanksgiving":
      // The fall-harvest look, from Halloween's end through US Thanksgiving.
      return [w([year, 11, 1], [year, 11, thanksgiving(year) + 1])];
    case "black-friday": {
      const bf = thanksgiving(year) + 1;
      return [w(addDays(year, 11, bf, -7), addDays(year, 11, bf, 3))];
    }
    case "cyber-monday": {
      const cm = addDays(year, 11, thanksgiving(year) + 1, 3);
      return [w(cm, plus(cm, 1))];
    }
    case "boxing-day":
      return [w([year, 12, 26], [year + 1, 1, 1])];
    case "january-sales":
      return [w([year, 1, 2], [year, 2, 1])];
    case "lunar-new-year": {
      const l = LUNAR_NEW_YEAR[year];
      return one(l ? w(addDays(year, l[0], l[1], -10), addDays(year, l[0], l[1], 16)) : null);
    }
    case "ramadan-eid": {
      const r = RAMADAN[year];
      if (!r) return [];
      const startYear = r[0][0] > r[1][0] ? year - 1 : year;
      return [w([startYear, r[0][0], r[0][1]], addDays(year, r[1][0], r[1][1], 4))];
    }
    case "diwali": {
      const d = DIWALI[year];
      return one(d ? w(addDays(year, d[0], d[1], -7), addDays(year, d[0], d[1], 3)) : null);
    }
    default:
      // Flash sale, clearance, grand opening, anniversary are merchant-specific.
      return [];
  }
}

/** The (first) window of an occasion in `year`; null when there is none. */
export function occasionWindow(occasion: Occasion, year: number, country = ""): DateWindow | null {
  return occasionWindows(occasion, year, country)[0] ?? null;
}

/** Current and future windows within the next `years` calendar years, soonest first. */
export function nextOccasionWindows(occasion: Occasion, now: number, tz: string, country = "", years = 2): DateWindow[] {
  const year = new Date(now).getUTCFullYear();
  const out: DateWindow[] = [];
  for (let y = year; y <= year + years; y++) {
    for (const win of occasionWindows(occasion, y, country)) if (wallToUtc(win.end, tz) > now) out.push(win);
  }
  return out.sort((a, b) => (a.start < b.start ? -1 : 1));
}

/** The next window (current or future) for `occasion` relative to `now` in `tz`. */
export function nextOccasionWindow(occasion: Occasion, now: number, tz: string, country = ""): DateWindow | null {
  return nextOccasionWindows(occasion, now, tz, country)[0] ?? null;
}

/** Occasions that can be auto-scheduled (have known dates). */
export const DATED_OCCASIONS: Occasion[] = (Object.keys(OCCASION_META) as Occasion[]).filter(
  (o) => occasionWindows(o, 2027).length > 0,
);

/** Occasions whose date depends on the country. */
export const COUNTRY_DATED: Occasion[] = ["mothers-day", "fathers-day"];

export interface YearQueueOptions {
  now: number;
  tz: string;
  occasions: Occasion[];
  /** Maps an occasion to the pack id to use. */
  packFor: (occasion: Occasion) => string;
  /** The store's main country: picks the local Mother's Day and Father's Day. */
  country?: string;
  /**
   * Countries to date separately (Pro geo-targeting). Country-dated
   * occasions then get one entry per distinct date, each limited to its
   * countries (the home country included); other countries see none.
   */
  markets?: string[];
  /** Only include windows starting within this many days. Default 366. */
  horizonDays?: number;
  idPrefix?: string;
}

/**
 * Builds schedule entries for the next 12 months. Priorities come from the
 * occasion, so holidays interrupt seasons (Easter over Spring, the 4th of July
 * over Summer) and sales interrupt everything.
 */
export function buildYearQueue(opts: YearQueueOptions): ScheduleEntry[] {
  const horizon = opts.now + (opts.horizonDays ?? 366) * 864e5;
  const home = (opts.country ?? "").toUpperCase();
  const out: ScheduleEntry[] = [];
  const push = (occasion: Occasion, win: DateWindow, countries: string[], suffix = "") =>
    out.push({
      id: `${opts.idPrefix ?? "q"}-${occasion}${win.key ? `-${win.key}` : ""}${suffix}-${win.start.slice(0, 4)}`,
      packId: opts.packFor(occasion),
      start: win.start,
      end: win.end,
      tz: occasion === "new-year" ? "local" : opts.tz,
      countries,
      repeat: "none",
      priority: OCCASION_META[occasion].priority,
    });
  const within = (win: DateWindow) => wallToUtc(win.start, opts.tz) <= horizon;

  for (const occasion of opts.occasions) {
    if (COUNTRY_DATED.includes(occasion)) {
      // Without markets: one entry for everyone, on the home country's date.
      // With markets: one entry per distinct date, each limited to its countries.
      const markets = [...new Set([home, ...(opts.markets ?? []).map((m) => m.toUpperCase())])].filter(Boolean);
      if (markets.length < 2) {
        const win = nextOccasionWindow(occasion, opts.now, opts.tz, home);
        if (win && within(win)) push(occasion, win, []);
        continue;
      }
      const groups = new Map<string, { win: DateWindow; countries: string[] }>();
      for (const c of markets) {
        const win = nextOccasionWindow(occasion, opts.now, opts.tz, c);
        if (!win || !within(win)) continue;
        const g = groups.get(win.start) ?? { win, countries: [] };
        g.countries.push(c);
        groups.set(win.start, g);
      }
      for (const g of groups.values()) push(occasion, g.win, g.countries.sort(), `-${g.countries[0].toLowerCase()}`);
      continue;
    }
    // Every window in the next year (US holidays have five).
    const seen = new Set<string>();
    for (const win of nextOccasionWindows(occasion, opts.now, opts.tz, home, 1)) {
      const k = win.key ?? "";
      if (seen.has(k) || !within(win)) continue;
      seen.add(k);
      push(occasion, win, []);
    }
  }
  return out.sort((a, b) => (a.start < b.start ? -1 : 1));
}
