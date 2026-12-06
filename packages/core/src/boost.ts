/**
 * Boosters: store-wide sales features that sit next to the decorations.
 *
 * - Free-shipping lights: bulbs light up as the cart nears the threshold,
 *   then, optionally, towards a second goal (a free gift or discount).
 * - Catch-a-deal: one gift drifts down the page; catching it shows a code.
 *   Everyone who catches it gets the same code, so it is not a prize draw.
 * - Advent calendar: one door per day with a message, code, link, picture or product.
 * - Delivery deadlines: "Order by {date}" per country.
 * - Shipping cut-off: "Order within 2h 13m to ship today", every shipping day.
 * - Southern seasons: seasonal packs flip for shoppers south of the equator.
 * - Uplift test: a share of consenting shoppers sees no decorations, so the
 *   admin can compare add-to-cart rates, orders and revenue.
 * - Numbers: aggregate daily counts of how often each tool is seen and used.
 *
 * Parsed here for the admin and for the storefront's booster chunk. The
 * storefront core does not import this file (bundle size).
 */
import { OCCASION_META } from "./occasions";
import { defaultCopy, withDefaultTranslations } from "./i18n/text";
import { LANGS } from "./i18n/langs";
import { safeImageUrl, safeLink } from "./config/parse";
import { wallToUtc } from "./schedule/tz";
export { SOUTHERN_COUNTRIES, applySouth } from "./south";
import type { AdventDoor, Boosters, Cutoff, Deadline, GlintfoxConfig, HeaderKind, Occasion, Pack, ParticleShape, SouthPatch } from "./types";

/**
 * Booster numbers: events counted once per shopper visit, per day, in aggregate.
 * The storefront sends these keys; the admin shows them per tool.
 */
export const STAT_KEYS = [
  "rb.v", "rb.c", // promo bar or ribbon seen, its code copied
  "fs.v", "fs.g", "fs.2", // free-shipping lights seen, free shipping reached, second goal reached
  "ca.v", "ca.c", "ca.k", // falling gift seen, caught, code copied
  "ad.v", "ad.o", "ad.k", "ad.p", // advent calendar seen, a door opened, code copied, product clicked
  "dl.v", "co.v", // delivery deadline seen, shipping cut-off seen
] as const;
export type StatKey = (typeof STAT_KEYS)[number];

export const BOOST_LIMITS = { doors: 31, deadlines: 20, holidays: 40, text: 120, code: 40 } as const;

export function defaultBoost(): Boosters {
  return {
    freeShip: { on: false, threshold: 50, gift: 0, giftText: "" },
    catch: { on: false, code: "", text: "" },
    advent: { on: false, start: "", days: 24, title: "", doors: [] },
    deadlines: { on: false, items: [] },
    cutoff: { on: false, time: "14:00", days: [1, 2, 3, 4, 5], holidays: [], text: "" },
    stats: true,
    south: false,
    uplift: { on: false, holdout: 20, id: "" },
    currency: "USD",
  };
}

type Obj = Record<string, unknown>;
const obj = (v: unknown): Obj => (typeof v === "object" && v !== null && !Array.isArray(v) ? (v as Obj) : {});
const bool = (v: unknown, d: boolean) => (typeof v === "boolean" ? v : d);
const text = (v: unknown, max: number = BOOST_LIMITS.text) => (typeof v === "string" ? v.replace(/[\u0000-\u001f\u007f<>]/g, "").trim().slice(0, max) : "");
const code = (v: unknown) => text(v, BOOST_LIMITS.code).replace(/\s+/g, "");
const num = (v: unknown, min: number, max: number, d: number) => {
  const n = typeof v === "string" && v.trim() ? Number(v) : v;
  return typeof n === "number" && Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : d;
};
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const day = (v: unknown) => (typeof v === "string" && DAY.test(v) && !Number.isNaN(Date.parse(v + "T00:00:00Z")) ? v : "");
const HANDLE = /^[a-z0-9][a-z0-9-]{0,254}$/;
export function parseBoost(input: unknown): Boosters {
  const raw = obj(input);
  const d = defaultBoost();
  const fs = obj(raw.freeShip);
  const ca = obj(raw.catch);
  const ad = obj(raw.advent);
  const dl = obj(raw.deadlines);
  const up = obj(raw.uplift);
  const co = obj(raw.cutoff);
  const days = Math.round(num(ad.days, 1, BOOST_LIMITS.doors, d.advent.days));
  const doors: AdventDoor[] = (Array.isArray(ad.doors) ? ad.doors : []).slice(0, days).map((x) => {
    const o = obj(x);
    const product = typeof o.product === "string" && HANDLE.test(o.product) ? o.product : "";
    const p = obj(o.p);
    const door: AdventDoor = { text: text(o.text), code: code(o.code), link: safeLink(o.link), image: safeImageUrl(o.image), product };
    if (product && typeof p.t === "string") door.p = { t: text(p.t), i: safeImageUrl(p.i) };
    return door;
  });
  const items: Deadline[] = [];
  for (const x of (Array.isArray(dl.items) ? dl.items : []).slice(0, BOOST_LIMITS.deadlines)) {
    const o = obj(x);
    const date = day(o.date);
    if (!date) continue;
    const countries = (Array.isArray(o.countries) ? o.countries : [])
      .map((c) => (typeof c === "string" ? c.trim().toUpperCase() : ""))
      .filter((c, i, a) => /^[A-Z]{2}$/.test(c) && a.indexOf(c) === i)
      .slice(0, 60);
    items.push({ countries, date, text: text(o.text) });
  }
  const cutoff: Cutoff = {
    on: false,
    time: typeof co.time === "string" && /^([01]\d|2[0-3]):[0-5]\d$/.test(co.time) ? co.time : d.cutoff.time,
    days: Array.isArray(co.days) ? [...new Set(co.days.filter((x): x is number => Number.isInteger(x) && x >= 0 && x <= 6))].sort() : d.cutoff.days,
    holidays: [...new Set((Array.isArray(co.holidays) ? co.holidays : []).map(day).filter(Boolean))].sort().slice(0, BOOST_LIMITS.holidays),
    text: text(co.text),
  };
  cutoff.on = bool(co.on, false) && cutoff.days.length > 0;
  const threshold = Math.round(num(fs.threshold, 1, 1e6, d.freeShip.threshold) * 100) / 100;
  const gift = Math.round(num(fs.gift, 0, 1e6, 0) * 100) / 100;
  const currency = typeof raw.currency === "string" && /^[A-Z]{3}$/.test(raw.currency) ? raw.currency : d.currency;
  return {
    // The second goal counts only above free shipping and with something to say.
    freeShip: { on: bool(fs.on, false), threshold, gift: gift > threshold && text(fs.giftText, 60) ? gift : 0, giftText: text(fs.giftText, 60) },
    catch: { on: bool(ca.on, false) && !!code(ca.code), code: code(ca.code), text: text(ca.text) },
    advent: { on: bool(ad.on, false) && !!day(ad.start), start: day(ad.start), days, title: text(ad.title, 60), doors },
    deadlines: { on: bool(dl.on, false) && items.length > 0, items },
    cutoff,
    stats: bool(raw.stats, d.stats),
    south: bool(raw.south, false),
    uplift: {
      on: bool(up.on, false),
      holdout: Math.round(num(up.holdout, 5, 50, d.uplift.holdout)),
      id: typeof up.id === "string" && /^[a-z0-9]{1,16}$/.test(up.id) ? up.id : "",
    },
    currency,
    ...(typeof raw.ep === "string" && /^https:\/\/[^\s"'<>]{1,300}$/.test(raw.ep) ? { ep: raw.ep } : {}),
  };
}

/** True when any booster that needs the booster chunk is on. */
export const anyBoostShown = (b: Boosters | undefined): boolean =>
  !!b && (b.freeShip.on || b.catch.on || b.advent.on || b.deadlines.on || b.cutoff.on);

/** "YYYY-MM-DD" for `now` in `tz` (shop timezone). */
export function dayIn(tz: string, now: number): string {
  try {
    return new Intl.DateTimeFormat("en-CA", { timeZone: tz, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
  } catch {
    return new Date(now).toISOString().slice(0, 10);
  }
}

/** Whole days from `a` to `b` ("YYYY-MM-DD"). */
export const daysBetween = (a: string, b: string): number => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / 864e5);

/** Today's advent door index (0-based), or -1 outside the calendar. */
export function adventToday(b: Boosters["advent"], tz: string, now: number): number {
  if (!b.on || !b.start) return -1;
  const i = daysBetween(b.start, dayIn(tz, now));
  return i >= 0 && i < b.days ? i : -1;
}

/** The deadline that applies to a shopper in `country` and has not passed yet. */
export function deadlineFor(b: Boosters["deadlines"], country: string, tz: string, now: number): Deadline | null {
  if (!b.on) return null;
  const today = dayIn(tz, now);
  const open = b.items.filter((d) => d.date >= today).sort((x, y) => (x.date < y.date ? -1 : 1));
  return open.find((d) => d.countries.includes(country)) ?? open.find((d) => !d.countries.length) ?? null;
}

/** Weekday (0 = Sunday) of a "YYYY-MM-DD" day. */
const weekday = (d: string) => new Date(d + "T12:00:00Z").getUTCDay();
const addDays = (d: string, n: number) => new Date(Date.parse(d + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);

/**
 * Shipping cut-off: on a shipping day before the cut-off time, the time left
 * (`left` ms, `day` = today). Otherwise the next shipping day (`left` = 0).
 * Null when off or when nothing ships in the next three weeks.
 */
export function cutoffStatus(c: Cutoff, tz: string, now: number): { left: number; day: string; inDays: number } | null {
  if (!c.on || !c.days.length) return null;
  const today = dayIn(tz, now);
  const ships = (d: string) => c.days.includes(weekday(d)) && !c.holidays.includes(d);
  if (ships(today)) {
    const left = wallToUtc(`${today}T${c.time}`, tz) - now;
    if (left > 0) return { left, day: today, inDays: 0 };
  }
  for (let i = 1; i <= 21; i++) {
    const d = addDays(today, i);
    if (ships(d)) return { left: 0, day: d, inDays: i };
  }
  return null;
}

/** Seasons that swap south of the equator. */
const MIRROR: Partial<Record<Occasion, Occasion>> = { winter: "summer", summer: "winter", spring: "autumn", autumn: "spring" };
/** Holidays that stay but lose the snow (Christmas in Sydney is in summer). */
const WARM: Partial<Record<Occasion, { s: ParticleShape; h: HeaderKind }>> = {
  christmas: { s: "stars", h: "lights" },
  "winter-holidays": { s: "sparkles", h: "lights" },
  "new-year": { s: "confetti", h: "lights" },
  hanukkah: { s: "sparkles", h: "lights" },
};
const same = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => x.toLowerCase() === b[i].toLowerCase());

/**
 * What changes for a southern-hemisphere shopper, or null when nothing does.
 * Only defaults change: colors, shapes and wording the merchant picked stay.
 */
export function southPatch(pack: Pack): SouthPatch | null {
  const o = pack.occasion;
  const meta = OCCASION_META[o];
  const opp = MIRROR[o];
  const el = pack.elements;
  if (opp) {
    const to = OCCASION_META[opp];
    const patch: SouthPatch = { o: opp };
    if (same(pack.palette, meta.palette)) patch.p = [...to.palette];
    if (el.particles.shape === meta.particle) patch.s = to.particle;
    if (el.header.kind === meta.header) patch.h = to.header;
    const lang = LANGS.find((l) => defaultCopy(o, pack.style, l).ribbon === el.ribbon.text);
    if (lang) {
      patch.r = defaultCopy(opp, pack.style, lang).ribbon;
      const langs = Object.keys(el.ribbon.tr ?? {});
      const flipped = withDefaultTranslations(
        { ...pack, occasion: opp, elements: { ...el, ribbon: { ...el.ribbon, text: patch.r, tr: undefined } } },
        langs,
      );
      if (flipped.elements.ribbon.tr) patch.rt = flipped.elements.ribbon.tr;
    }
    return patch;
  }
  const warm = WARM[o];
  if (!warm) return null;
  const patch: SouthPatch = { o };
  if (el.particles.shape === "snow") patch.s = warm.s;
  if (el.header.kind === "icicles") patch.h = warm.h;
  return patch.s || patch.h ? patch : null;
}

/** Southern patches for the published packs. */
export function southPatches(cfg: Pick<GlintfoxConfig, "packs" | "boost">): Record<string, SouthPatch> | undefined {
  if (!cfg.boost?.south) return undefined;
  let out: Record<string, SouthPatch> | undefined;
  for (const p of cfg.packs) {
    const patch = southPatch(p);
    if (patch) (out ??= {})[p.id] = patch;
  }
  return out;
}
