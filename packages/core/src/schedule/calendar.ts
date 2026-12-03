/**
 * Occasion date windows and the "queue my whole year" template.
 *
 * Moving holidays (Easter, Lunar New Year, Ramadan/Eid, Diwali) come from
 * tables. Islamic dates depend on moon sighting and Diwali on regional
 * calendars, so those are approximate (±1 day); merchants can adjust any entry.
 */
import { OCCASION_META } from "../occasions";
import type { Occasion, ScheduleEntry } from "../types";
import { formatWall, wallToUtc } from "./tz";

type MD = [month: number, day: number];

const EASTER: Record<number, MD> = { 2026: [4, 5], 2027: [3, 28], 2028: [4, 16], 2029: [4, 1], 2030: [4, 21], 2031: [4, 13], 2032: [3, 28] };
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

export const TABLE_YEARS = { from: 2026, to: 2030 } as const;

function addDays(y: number, m: number, d: number, n: number): [number, number, number] {
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()];
}

/** US Thanksgiving: fourth Thursday of November. */
export function thanksgiving(year: number): number {
  const dow = new Date(Date.UTC(year, 10, 1)).getUTCDay();
  return 1 + ((4 - dow + 7) % 7) + 21;
}

export interface DateWindow {
  /** Wall-clock "YYYY-MM-DDTHH:mm" */
  start: string;
  end: string;
}

const w = (a: [number, number, number], b: [number, number, number]): DateWindow => ({
  start: formatWall({ y: a[0], mo: a[1], d: a[2], h: 0, mi: 0 }),
  end: formatWall({ y: b[0], mo: b[1], d: b[2], h: 0, mi: 0 }),
});

/**
 * The decoration window for an occasion whose main day falls in `year`
 * (end is exclusive, at midnight). Returns null when we have no date data.
 */
export function occasionWindow(occasion: Occasion, year: number): DateWindow | null {
  switch (occasion) {
    case "christmas":
      return w([year, 12, 1], [year, 12, 27]);
    case "new-year":
      return w([year - 1, 12, 27], [year, 1, 3]);
    case "winter":
      return w([year, 1, 3], [year, 3, 1]);
    case "valentines":
      return w([year, 2, 1], [year, 2, 15]);
    case "spring":
      return w([year, 3, 20], [year, 5, 1]);
    case "summer":
      return w([year, 6, 21], [year, 9, 1]);
    case "autumn":
      return w([year, 9, 22], [year, 10, 15]);
    case "halloween":
      return w([year, 10, 15], [year, 11, 1]);
    case "black-friday": {
      const bf = thanksgiving(year) + 1;
      return w(addDays(year, 11, bf, -7), addDays(year, 11, bf, 3));
    }
    case "cyber-monday": {
      const cm = addDays(year, 11, thanksgiving(year) + 1, 3);
      return w(cm, addDays(cm[0], cm[1], cm[2], 1));
    }
    case "easter": {
      const e = EASTER[year];
      return e ? w(addDays(year, e[0], e[1], -14), addDays(year, e[0], e[1], 2)) : null;
    }
    case "lunar-new-year": {
      const l = LUNAR_NEW_YEAR[year];
      return l ? w(addDays(year, l[0], l[1], -10), addDays(year, l[0], l[1], 16)) : null;
    }
    case "ramadan-eid": {
      const r = RAMADAN[year];
      if (!r) return null;
      const startYear = r[0][0] > r[1][0] ? year - 1 : year;
      return w([startYear, r[0][0], r[0][1]], addDays(year, r[1][0], r[1][1], 4));
    }
    case "diwali": {
      const d = DIWALI[year];
      return d ? w(addDays(year, d[0], d[1], -7), addDays(year, d[0], d[1], 3)) : null;
    }
    default:
      // Flash sale, clearance, grand opening, anniversary are merchant-specific.
      return null;
  }
}

/** The next window (current or future) for `occasion` relative to `now` in `tz`. */
export function nextOccasionWindow(occasion: Occasion, now: number, tz: string): DateWindow | null {
  const year = new Date(now).getUTCFullYear();
  for (let y = year; y <= year + 2; y++) {
    const win = occasionWindow(occasion, y);
    if (win && wallToUtc(win.end, tz) > now) return win;
  }
  return null;
}

/** Occasions that can be auto-scheduled (have known dates). */
export const DATED_OCCASIONS: Occasion[] = (Object.keys(OCCASION_META) as Occasion[]).filter(
  (o) => occasionWindow(o, 2027) !== null,
);

export interface YearQueueOptions {
  now: number;
  tz: string;
  occasions: Occasion[];
  /** Maps an occasion to the pack id to use. */
  packFor: (occasion: Occasion) => string;
  /** Only include windows starting within this many days. Default 366. */
  horizonDays?: number;
  idPrefix?: string;
}

/**
 * Builds schedule entries for the next 12 months. Holidays and sale events get
 * a higher priority than seasons, so e.g. Black Friday interrupts Autumn and
 * Christmas wins over Winter.
 */
export function buildYearQueue(opts: YearQueueOptions): ScheduleEntry[] {
  const horizon = opts.now + (opts.horizonDays ?? 366) * 864e5;
  const out: ScheduleEntry[] = [];
  for (const occasion of opts.occasions) {
    const win = nextOccasionWindow(occasion, opts.now, opts.tz);
    if (!win || wallToUtc(win.start, opts.tz) > horizon) continue;
    const group = OCCASION_META[occasion].group;
    out.push({
      id: `${opts.idPrefix ?? "q"}-${occasion}-${win.start.slice(0, 4)}`,
      packId: opts.packFor(occasion),
      start: win.start,
      end: win.end,
      tz: occasion === "new-year" ? "local" : opts.tz,
      countries: [],
      repeat: "none",
      priority: group === "sale" ? 20 : group === "holiday" ? 10 : 0,
    });
  }
  return out.sort((a, b) => (a.start < b.start ? -1 : 1));
}
