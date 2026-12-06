/**
 * Tolerant config parser.
 *
 * The storefront must never crash or break a page because of a malformed or
 * outdated metafield, so `parseConfig` never throws: it clamps numbers, drops
 * unknown keys, fills defaults and, when the input is unusable, returns a
 * disabled config. Pass a `warnings` array to collect what was fixed (the
 * admin shows these; the storefront ignores them).
 *
 * Deliberately dependency-free (no zod) because it ships in the < 15 KB
 * storefront bundle.
 */
import { normalizeHex } from "../color";
import {
  CORNERS,
  HEADER_KINDS,
  PAGE_TYPES,
  PARTICLE_SHAPES,
  LEGACY_STYLES,
  SCROLL_MODES,
  type Corner,
  type Devices,
  type GlintfoxConfig,
  type Pack,
  type PageType,
  type ScheduleEntry,
} from "../types";
import { baseElements, defaultConfig } from "./defaults";
import type { Occasion, PackElements, Style } from "../types";

type Obj = Record<string, unknown>;

export interface ParseDefaults {
  /** Element defaults for an occasion; the storefront uses generic ones. */
  elements(occasion: Occasion): PackElements;
  /** Fallback palette when a pack has fewer than 2 valid colors. */
  palette(occasion: Occasion): string[];
  /**
   * Known occasion and style ids (admin). The storefront leaves them out to
   * stay small: it accepts any well-formed id the admin published, and an
   * unknown one simply finds no art or style chunk.
   */
  ids?: { occasions: readonly string[]; styles: readonly string[] };
  /** Booster parser (admin). The storefront core leaves `boost` out to stay small. */
  boost?(raw: unknown): GlintfoxConfig["boost"];
}

const ID = /^[a-z][a-z-]{1,23}$/;

/**
 * The storefront build defines __GLINTFOX_LEAN__, which drops the warning
 * texts below (the shopper never sees them; the admin does).
 */
declare const __GLINTFOX_LEAN__: boolean | undefined;

export const GENERIC: ParseDefaults = {
  elements: baseElements,
  palette: () => ["#b3202a", "#1f6b3a", "#e6c068", "#ffffff"],
};
type Warn = (msg: string) => void;

export const LIMITS = {
  packs: 50,
  schedule: 200,
  patterns: 30,
  badgeItems: 250,
  text: 120,
  code: 40,
  url: 2048,
} as const;

const isObj = (v: unknown): v is Obj => typeof v === "object" && v !== null && !Array.isArray(v);
const asObj = (v: unknown): Obj => (isObj(v) ? v : {});

function num(v: unknown, min: number, max: number, def: number): number {
  const n = typeof v === "string" && v.trim() !== "" ? Number(v) : v;
  if (typeof n !== "number" || !Number.isFinite(n)) return def;
  return Math.min(max, Math.max(min, Math.round(n)));
}

const bool = (v: unknown, def: boolean): boolean => (typeof v === "boolean" ? v : def);

function str(v: unknown, def: string, max: number = LIMITS.text): string {
  if (typeof v !== "string") return def;
  // Strip control characters and angle brackets: the storefront only uses textContent,
  // but the value is also serialised into a <script type="application/json"> by Liquid.
  return v.replace(/[\u0000-\u001f\u007f<>]/g, "").slice(0, max);
}

function oneOf<T extends string>(v: unknown, list: readonly T[], def: T): T {
  return typeof v === "string" && (list as readonly string[]).includes(v) ? (v as T) : def;
}

function listOf<T extends string>(v: unknown, list: readonly T[]): T[] {
  if (!Array.isArray(v)) return [];
  const out: T[] = [];
  for (const x of v) if ((list as readonly string[]).includes(x as string) && !out.includes(x as T)) out.push(x as T);
  return out;
}

/** Per-language texts: up to 30 "de" / "pt-br" keys. */
function trMap(v: unknown, max: number): Record<string, string> | undefined {
  let out: Record<string, string> | undefined;
  for (const [k, s] of Object.entries(asObj(v)).slice(0, 30)) {
    const t = str(s, "", max).trim();
    if (/^[a-z]{2}(-[a-z]{2})?$/i.test(k) && t) (out ??= {})[k.toLowerCase()] = t;
  }
  return out;
}

/** Only https:// URLs (merchant uploads live on cdn.shopify.com). */
export function safeImageUrl(v: unknown): string {
  if (typeof v !== "string" || v.length > LIMITS.url) return "";
  return /^https:\/\/[^\s"'<>]+$/i.test(v) ? v : "";
}

/** Relative store paths or https URLs; rejects javascript: and friends. */
export function safeLink(v: unknown): string {
  if (typeof v !== "string" || v.length > LIMITS.url) return "";
  const s = v.trim();
  if (/^\/(?!\/)[^\s"'<>]*$/.test(s)) return s;
  return /^https:\/\/[^\s"'<>]+$/i.test(s) ? s : "";
}

function devices(v: unknown, def: Devices): Devices {
  const o = asObj(v);
  return { desktop: bool(o.desktop, def.desktop), mobile: bool(o.mobile, def.mobile) };
}

function patterns(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v
    .filter((p): p is string => typeof p === "string")
    .map((p) => p.trim())
    .filter((p) => p.startsWith("/") && p.length <= 200)
    .slice(0, LIMITS.patterns);
}

const WALL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

export function isValidTimeZone(tz: unknown): tz is string {
  if (typeof tz !== "string" || !tz) return false;
  if (tz === "UTC" || tz === "local") return true;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function parsePack(input: unknown, warn: Warn = () => {}, defaults: ParseDefaults = GENERIC): Pack | null {
  if (!isObj(input)) return null;
  const known = defaults.ids;
  const occasion = (known ? oneOf(input.occasion, known.occasions, "christmas") : typeof input.occasion === "string" && ID.test(input.occasion) ? input.occasion : "christmas") as Occasion;
  if (input.occasion !== occasion) (typeof __GLINTFOX_LEAN__ != "undefined" && __GLINTFOX_LEAN__) || warn(`pack: unknown occasion "${String(input.occasion)}", using ${occasion}`);
  const rawStyle = LEGACY_STYLES[input.style as string] ?? input.style;
  const style = (known ? oneOf(rawStyle, known.styles, "flat") : typeof rawStyle === "string" && ID.test(rawStyle) ? rawStyle : "flat") as Style;
  const id = str(input.id, "", 64).replace(/[^\w-]/g, "");
  if (!id) {
    (typeof __GLINTFOX_LEAN__ != "undefined" && __GLINTFOX_LEAN__) || warn("pack: missing id, dropped");
    return null;
  }
  const d = defaults.elements(occasion);
  const el = asObj(input.elements);

  let palette = Array.isArray(input.palette)
    ? (input.palette.map(normalizeHex).filter(Boolean) as string[]).slice(0, 5)
    : [];
  if (palette.length < 2) palette = [...defaults.palette(occasion)];

  const p = asObj(el.particles);
  const h = asObj(el.header);
  const c = asObj(el.corners);
  const hero = asObj(el.hero);
  const r = asObj(el.ribbon);
  const b = asObj(el.badges);
  const rule = asObj(b.rule);
  const t = asObj(input.targeting);

  const items: Record<string, string> = {};
  for (const [handle, text] of Object.entries(asObj(b.items)).slice(0, LIMITS.badgeItems)) {
    if (/^[\w-]{1,255}$/.test(handle) && typeof text === "string") items[handle] = str(text, "", 40);
  }

  let pages = listOf<PageType>(t.pages, PAGE_TYPES);
  if (!Array.isArray(t.pages)) pages = ["all"];

  const endsAt = typeof r.endsAt === "string" && /^[^/]+(\/[17](\/[A-Za-z][\w+-]*(\/[A-Za-z0-9][\w+-]*){0,2})?)?$/.test(r.endsAt) && !Number.isNaN(Date.parse(r.endsAt.split("/")[0])) ? r.endsAt : "";

  return {
    id,
    name: str(input.name, occasion, 80),
    occasion,
    style,
    palette,
    targeting: { pages, include: patterns(t.include), exclude: patterns(t.exclude) },
    elements: {
      particles: {
        on: bool(p.on, d.particles.on),
        devices: devices(p.devices, d.particles.devices),
        shape: oneOf(p.shape, PARTICLE_SHAPES, d.particles.shape),
        image: safeImageUrl(p.image),
        density: num(p.density, 0, 100, d.particles.density),
        speed: num(p.speed, 0, 100, d.particles.speed),
        size: num(p.size, 0, 100, d.particles.size),
        wind: num(p.wind, -100, 100, d.particles.wind),
        opacity: num(p.opacity, 0, 100, d.particles.opacity),
        mobileDensity: num(p.mobileDensity, 0, 100, d.particles.mobileDensity),
      },
      header: {
        on: bool(h.on, d.header.on),
        devices: devices(h.devices, d.header.devices),
        kind: oneOf(h.kind, HEADER_KINDS, d.header.kind),
        anchor: oneOf(h.anchor, ["top", "header"] as const, d.header.anchor),
        twinkle: bool(h.twinkle, d.header.twinkle),
        size: num(h.size, 0, 100, d.header.size),
        scroll: oneOf(h.scroll, SCROLL_MODES, d.header.scroll),
      },
      corners: {
        on: bool(c.on, d.corners.on),
        devices: devices(c.devices, d.corners.devices),
        positions: Array.isArray(c.positions) ? listOf<Corner>(c.positions, CORNERS) : d.corners.positions,
        frame: bool(c.frame, d.corners.frame),
        size: num(c.size, 0, 100, d.corners.size),
        image: safeImageUrl(c.image),
        scroll: oneOf(c.scroll, SCROLL_MODES, d.corners.scroll),
      },
      hero: {
        on: bool(hero.on, d.hero.on),
        devices: devices(hero.devices, d.hero.devices),
        selector: str(hero.selector, "", 200),
      },
      ribbon: {
        on: bool(r.on, d.ribbon.on),
        devices: devices(r.devices, d.ribbon.devices),
        kind: oneOf(r.kind, ["corner", "bar"] as const, d.ribbon.kind),
        corner: oneOf(r.corner, ["tl", "tr"] as const, d.ribbon.corner),
        text: str(r.text, d.ribbon.text, 80),
        endsAt,
        code: str(r.code, "", LIMITS.code).replace(/\s/g, ""),
        link: safeLink(r.link),
        tr: trMap(r.tr, 80),
      },
      badges: {
        on: bool(b.on, d.badges.on),
        devices: devices(b.devices, d.badges.devices),
        text: str(b.text, d.badges.text, 40),
        rule: {
          mode: oneOf(rule.mode, ["manual", "tag", "collection", "on-sale"] as const, "manual"),
          value: str(rule.value, "", 255),
        },
        items,
        tr: trMap(b.tr, 40),
      },
      cursor: { on: bool(asObj(el.cursor).on, false) },
      sound: { on: bool(asObj(el.sound).on, false), volume: num(asObj(el.sound).volume, 0, 100, 40) },
    },
  };
}

export function parseScheduleEntry(input: unknown, packIds: Set<string>, warn: Warn = () => {}): ScheduleEntry | null {
  if (!isObj(input)) return null;
  const id = str(input.id, "", 64);
  const packId = str(input.packId, "", 64);
  if (!id || !packIds.has(packId)) {
    (typeof __GLINTFOX_LEAN__ != "undefined" && __GLINTFOX_LEAN__) || warn(`schedule: entry "${id}" references unknown pack "${packId}", dropped`);
    return null;
  }
  const start = typeof input.start === "string" && WALL.test(input.start) ? input.start : "";
  const end = typeof input.end === "string" && WALL.test(input.end) ? input.end : "";
  if (!start || !end || end <= start) {
    (typeof __GLINTFOX_LEAN__ != "undefined" && __GLINTFOX_LEAN__) || warn(`schedule: entry "${id}" has an invalid date range, dropped`);
    return null;
  }
  const tz = isValidTimeZone(input.tz) ? input.tz : "UTC";
  if (tz !== input.tz) (typeof __GLINTFOX_LEAN__ != "undefined" && __GLINTFOX_LEAN__) || warn(`schedule: entry "${id}" has an invalid timezone, using UTC`);
  const countries = Array.isArray(input.countries)
    ? [...new Set(input.countries.filter((x): x is string => typeof x === "string" && /^[A-Za-z]{2}$/.test(x)).map((x) => x.toUpperCase()))]
    : [];
  return {
    id,
    packId,
    start,
    end,
    tz,
    countries,
    repeat: oneOf(input.repeat, ["none", "yearly"] as const, "none"),
    priority: num(input.priority, -100, 100, 0),
  };
}

export function parseConfig(input: unknown, warnings?: string[], defaults: ParseDefaults = GENERIC): GlintfoxConfig {
  const warn: Warn = (m) => warnings?.push(m);
  let raw = input;
  if (typeof raw === "string") {
    try {
      raw = JSON.parse(raw);
    } catch {
      (typeof __GLINTFOX_LEAN__ != "undefined" && __GLINTFOX_LEAN__) || warn("config: not valid JSON, decorations disabled");
      return defaultConfig();
    }
  }
  const def = defaultConfig();
  if (!isObj(raw)) {
    (typeof __GLINTFOX_LEAN__ != "undefined" && __GLINTFOX_LEAN__) || warn("config: missing, decorations disabled");
    return def;
  }
  if (raw.v !== 1) (typeof __GLINTFOX_LEAN__ != "undefined" && __GLINTFOX_LEAN__) || warn(`config: unknown version ${String(raw.v)}, parsed as v1`);

  const packs: Pack[] = [];
  const seen = new Set<string>();
  for (const p of (Array.isArray(raw.packs) ? raw.packs : []).slice(0, LIMITS.packs)) {
    const pack = parsePack(p, warn, defaults);
    if (pack && !seen.has(pack.id)) {
      seen.add(pack.id);
      packs.push(pack);
    }
  }
  const schedule: ScheduleEntry[] = [];
  for (const e of (Array.isArray(raw.schedule) ? raw.schedule : []).slice(0, LIMITS.schedule)) {
    const entry = parseScheduleEntry(e, seen, warn);
    if (entry) schedule.push(entry);
  }
  const a = asObj(raw.a11y);
  const activePackId = typeof raw.activePackId === "string" && seen.has(raw.activePackId) ? raw.activePackId : null;
  if (raw.activePackId && !activePackId) (typeof __GLINTFOX_LEAN__ != "undefined" && __GLINTFOX_LEAN__) || warn("config: active pack not found");

  return {
    v: 1,
    enabled: bool(raw.enabled, def.enabled),
    // Snapshots published before the 2026 price list say "season" or "pro".
    plan: oneOf(raw.plan == "season" ? "holiday" : raw.plan == "pro" ? "growth" : raw.plan, ["free", "holiday", "decor", "growth"] as const, "free"),
    planExpiresAt: num(raw.planExpiresAt, 0, Number.MAX_SAFE_INTEGER, 0),
    poweredBy: bool(raw.poweredBy, false),
    perf: oneOf(raw.perf, ["auto", "saver", "full"] as const, "auto"),
    a11y: {
      pauseControl: bool(a.pauseControl, def.a11y.pauseControl),
      textSafe: bool(a.textSafe, def.a11y.textSafe),
      motion: oneOf(a.motion, ["respect", "always-static"] as const, "respect"),
    },
    tz: isValidTimeZone(raw.tz) && raw.tz !== "local" ? raw.tz : "UTC",
    activePackId,
    packs,
    schedule,
    ...(defaults.boost ? { boost: defaults.boost(raw.boost) } : {}),
  };
}
