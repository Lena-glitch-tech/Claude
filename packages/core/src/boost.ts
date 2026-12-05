/**
 * Boosters: store-wide sales features that sit next to the decorations.
 *
 * - Free-shipping lights: bulbs light up as the cart nears the threshold.
 * - Catch-a-deal: one gift drifts down the page; catching it shows a code.
 *   Everyone who catches it gets the same code, so it is not a prize draw.
 * - Advent calendar: one door per day with a message, code or link.
 * - Delivery deadlines: "Order by {date}" per country.
 * - Southern seasons: seasonal packs flip for shoppers south of the equator.
 * - Uplift test: a share of consenting shoppers sees no decorations, so the
 *   admin can compare add-to-cart rates.
 *
 * Parsed here for the admin and for the storefront's booster chunk. The
 * storefront core does not import this file (bundle size).
 */
import { OCCASION_META } from "./occasions";
import { defaultCopy, withDefaultTranslations } from "./i18n/text";
import { LANGS } from "./i18n/langs";
import { safeLink } from "./config/parse";
export { SOUTHERN_COUNTRIES, applySouth } from "./south";
import type { AdventDoor, Boosters, Deadline, GlintfoxConfig, HeaderKind, Occasion, Pack, ParticleShape, SouthPatch } from "./types";

export const BOOST_LIMITS = { doors: 31, deadlines: 20, text: 120, code: 40 } as const;

export function defaultBoost(): Boosters {
  return {
    freeShip: { on: false, threshold: 50 },
    catch: { on: false, code: "", text: "" },
    advent: { on: false, start: "", days: 24, title: "", doors: [] },
    deadlines: { on: false, items: [] },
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
export function parseBoost(input: unknown): Boosters {
  const raw = obj(input);
  const d = defaultBoost();
  const fs = obj(raw.freeShip);
  const ca = obj(raw.catch);
  const ad = obj(raw.advent);
  const dl = obj(raw.deadlines);
  const up = obj(raw.uplift);
  const days = Math.round(num(ad.days, 1, BOOST_LIMITS.doors, d.advent.days));
  const doors: AdventDoor[] = (Array.isArray(ad.doors) ? ad.doors : []).slice(0, days).map((x) => {
    const o = obj(x);
    return { text: text(o.text), code: code(o.code), link: safeLink(o.link) };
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
  const currency = typeof raw.currency === "string" && /^[A-Z]{3}$/.test(raw.currency) ? raw.currency : d.currency;
  return {
    freeShip: { on: bool(fs.on, false), threshold: Math.round(num(fs.threshold, 1, 1e6, d.freeShip.threshold) * 100) / 100 },
    catch: { on: bool(ca.on, false) && !!code(ca.code), code: code(ca.code), text: text(ca.text) },
    advent: { on: bool(ad.on, false) && !!day(ad.start), start: day(ad.start), days, title: text(ad.title, 60), doors },
    deadlines: { on: bool(dl.on, false) && items.length > 0, items },
    south: bool(raw.south, false),
    uplift: {
      on: bool(up.on, false),
      holdout: Math.round(num(up.holdout, 5, 50, d.uplift.holdout)),
      id: typeof up.id === "string" && /^[a-z0-9]{1,16}$/.test(up.id) ? up.id : "",
    },
    currency,
  };
}

/** True when any booster that needs the booster chunk is on. */
export const anyBoostShown = (b: Boosters | undefined): boolean =>
  !!b && (b.freeShip.on || b.catch.on || b.advent.on || b.deadlines.on);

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
