/**
 * Glintfox configuration model.
 *
 * The same shape is stored in the app database (draft) and published to the
 * AppInstallation app-data metafield `glintfox.config` (storefront snapshot).
 * Keep it compact: every byte is inlined into every storefront page.
 */

export const OCCASIONS = [
  // Seasonal
  "winter-holidays", "christmas", "winter", "halloween", "autumn", "spring", "summer", "graduation", "back-to-school",
  // Holidays
  "hanukkah", "new-year", "valentines", "st-patricks", "easter", "mothers-day", "fathers-day", "usa", "thanksgiving",
  "lunar-new-year", "ramadan-eid", "diwali",
  // Sale events
  "black-friday", "cyber-monday", "boxing-day", "january-sales", "flash-sale", "clearance", "grand-opening", "anniversary",
] as const;
export type Occasion = (typeof OCCASIONS)[number];

export const STYLES = [
  "cartoon", "doodle", "classic", "minimal", "kawaii", "watercolor", "retro",
  "pixel", "flat", "luxe", "papercut", "neon", "clay", "folk",
] as const;
export type Style = (typeof STYLES)[number];

/** Style ids from earlier versions, mapped to their successors when a config is read. */
export const LEGACY_STYLES: Record<string, Style> = { classy: "luxe", realistic: "classic" };

export const PARTICLE_SHAPES = [
  "snow", "confetti", "leaves", "petals", "hearts", "sparkles", "shamrocks", "stars",
  "pumpkins", "bats", "eggs", "fireworks", "custom",
] as const;
export type ParticleShape = (typeof PARTICLE_SHAPES)[number];

export const HEADER_KINDS = ["garland", "lights", "bunting", "icicles", "stockings", "vine", "fans"] as const;
export type HeaderKind = (typeof HEADER_KINDS)[number];

export const CORNERS = ["tl", "tr", "bl", "br"] as const;
export type Corner = (typeof CORNERS)[number];

export const SCROLL_MODES = ["stay", "away"] as const;

export const PAGE_TYPES = ["all", "home", "collection", "product", "cart", "page", "blog", "search", "other"] as const;
export type PageType = (typeof PAGE_TYPES)[number];

export type PerfMode = "auto" | "saver" | "full";
export type PlanId = "free" | "holiday" | "decor" | "growth";

/** Which devices an element shows on. */
export interface Devices {
  desktop: boolean;
  mobile: boolean;
}

export interface ParticlesEl {
  on: boolean;
  devices: Devices;
  shape: ParticleShape;
  /** CDN URL of a merchant-uploaded image, used when shape = "custom". */
  image: string;
  /** 0–100 */
  density: number;
  /** 0–100 */
  speed: number;
  /** 0–100 */
  size: number;
  /** -100 (blowing left) … 100 (blowing right) */
  wind: number;
  /** 0–100 */
  opacity: number;
  /** Multiplier (0–100 %) applied to density on mobile. */
  mobileDensity: number;
}

export interface HeaderEl {
  on: boolean;
  devices: Devices;
  kind: HeaderKind;
  /** "top" hangs from the top of the page, "header" from the bottom edge of the theme header. */
  anchor: "top" | "header";
  twinkle: boolean;
  /** 0–100 → scales the decor height */
  size: number;
  scroll: ScrollMode;
}

export interface CornersEl {
  on: boolean;
  devices: Devices;
  positions: Corner[];
  /** Thin decorative frame around the viewport. */
  frame: boolean;
  /** 0–100 */
  size: number;
  image: string;
  scroll: ScrollMode;
}

/**
 * While shoppers scroll: "stay" keeps the decor on screen (below the header while it
 * shows, else at the top of the screen); "away" leaves it where it started, so it
 * scrolls off with the top of the page.
 */
export type ScrollMode = (typeof SCROLL_MODES)[number];

export interface HeroEl {
  on: boolean;
  devices: Devices;
  /** Optional CSS selector of the hero element; auto-detected when empty. */
  selector: string;
}

export interface RibbonEl {
  on: boolean;
  devices: Devices;
  kind: "corner" | "bar";
  /** For kind = "corner" */
  corner: "tl" | "tr";
  text: string;
  /**
   * ISO 8601 instant the countdown ends at; empty = no countdown. A "/1" or "/7"
   * suffix repeats it every day or week (daily / weekly flash sales): the
   * countdown then runs to the next end after now.
   */
  endsAt: string;
  /** Discount code shown with a copy button; empty = none. */
  code: string;
  link: string;
  /** Text per language ("de" → "Frohe Weihnachten"); the shopper's language wins over `text`. */
  tr?: Record<string, string>;
}

export interface BadgesEl {
  on: boolean;
  devices: Devices;
  /** Default badge text, e.g. "Holiday Pick". */
  text: string;
  /** How the admin chooses products. Resolved at publish time into `items`. */
  rule: { mode: "manual" | "tag" | "collection" | "on-sale"; value: string };
  /** handle → badge text ("-30%", "Holiday Pick"). Filled at publish time. */
  items: Record<string, string>;
  /** Badge text per language, like `RibbonEl.tr`. */
  tr?: Record<string, string>;
}

export interface CursorEl {
  on: boolean;
}

export interface SoundEl {
  on: boolean;
  /** 0–100 */
  volume: number;
}

export interface PackElements {
  particles: ParticlesEl;
  header: HeaderEl;
  corners: CornersEl;
  hero: HeroEl;
  ribbon: RibbonEl;
  badges: BadgesEl;
  cursor: CursorEl;
  sound: SoundEl;
}

export interface Targeting {
  pages: PageType[];
  /** Path patterns, `*` wildcard, e.g. "/collections/sale*". Matched in addition to `pages`. */
  include: string[];
  /** Path patterns that always hide decor. */
  exclude: string[];
}

export interface Pack {
  id: string;
  name: string;
  occasion: Occasion;
  style: Style;
  /** 2–5 hex colors; index 0 = primary, 1 = secondary, 2 = accent, 3+ extras. */
  palette: string[];
  targeting: Targeting;
  elements: PackElements;
}

export interface ScheduleEntry {
  id: string;
  packId: string;
  /** Wall-clock "YYYY-MM-DDTHH:mm" in `tz`. */
  start: string;
  end: string;
  /** IANA timezone, or "local" to use each shopper's own clock. */
  tz: string;
  /** ISO 3166-1 alpha-2 codes; empty = every country. */
  countries: string[];
  repeat: "none" | "yearly";
  /** Higher wins when entries overlap. */
  priority: number;
}

export interface A11ySettings {
  /** Always show a small "pause animations" control while anything moves. */
  pauseControl: boolean;
  /** Fade particles over text, buttons and navigation. */
  textSafe: boolean;
  /** "respect": follow prefers-reduced-motion. "always-static": never animate. */
  motion: "respect" | "always-static";
}

/** One door of the advent-style calendar. */
export interface AdventDoor {
  text: string;
  /** Discount code shown on that day only; empty = none. */
  code: string;
  link: string;
  /** Merchant artwork (https URL from their uploads) shown when the door opens; empty = none. */
  image: string;
  /** Product handle shown behind the door; empty = none. Resolved at publish into `p`. */
  product: string;
  /** The product's title and picture (storefront snapshot; filled at publish). */
  p?: { t: string; i: string };
}

/** Daily "order within … to ship today" countdown. */
export interface Cutoff {
  on: boolean;
  /** Last order time for same-day shipping, "HH:MM" in the shop timezone. */
  time: string;
  /** Shipping weekdays, 0 = Sunday … 6 = Saturday. */
  days: number[];
  /** Days without shipping ("YYYY-MM-DD"), e.g. public holidays. */
  holidays: string[];
  /** Optional wording with {time}; empty = the translated default. */
  text: string;
}

/** A "order by" date shown to shoppers in `countries` (empty = everyone else). */
export interface Deadline {
  countries: string[];
  /** Last order day, "YYYY-MM-DD" in the shop timezone. */
  date: string;
  /** Optional wording with {date}; empty = the translated default. */
  text: string;
}

/** Store-wide sales features ("boosters"), separate from packs. */
export interface Boosters {
  /** Lights fill up as the cart nears the free-shipping threshold. */
  freeShip: {
    on: boolean;
    threshold: number;
    /** Optional second goal above free shipping (a free gift or discount the merchant set up); 0 = none. */
    gift: number;
    /** What the second goal unlocks ("a free gift"). */
    giftText: string;
  };
  /** One falling gift a shopper can catch to reveal a code (the same code for everyone). */
  catch: { on: boolean; code: string; text: string };
  advent: { on: boolean; start: string; days: number; title: string; doors: AdventDoor[] };
  deadlines: { on: boolean; items: Deadline[] };
  cutoff: Cutoff;
  /** Count, per day, how often shoppers see and use each booster and the promo bar (aggregate, with analytics consent). */
  stats: boolean;
  /** Flip seasonal packs for shoppers in the southern hemisphere. */
  south: boolean;
  /** Decorated vs. undecorated comparison. `id` changes whenever a new test starts. */
  uplift: { on: boolean; holdout: number; id: string };
  /** ISO currency of the shop (the free-shipping threshold's currency). */
  currency: string;
  /** Storefront snapshot only: where the booster chunk sends counts (set at publish while `stats` is on). */
  ep?: string;
}

/** Visual changes for southern-hemisphere shoppers, computed at publish time. */
export interface SouthPatch {
  /** Occasion whose art and defaults to use instead. */
  o: Occasion;
  /** Palette, when the pack still used the occasion's default one. */
  p?: string[];
  /** Particle shape and header kind. */
  s?: ParticleShape;
  h?: HeaderKind;
  /** Ribbon text and its translations, when it was a default text. */
  r?: string;
  rt?: Record<string, string>;
}

export interface GlintfoxConfig {
  v: 1;
  /** Master toggle. */
  enabled: boolean;
  plan: PlanId;
  /** Epoch ms after which the storefront falls back to the free plan (season pass). 0 = never. */
  planExpiresAt: number;
  poweredBy: boolean;
  perf: PerfMode;
  a11y: A11ySettings;
  /** Shop IANA timezone. */
  tz: string;
  /** Pack shown when no schedule entry is active; null = nothing. */
  activePackId: string | null;
  packs: Pack[];
  schedule: ScheduleEntry[];
  /**
   * Boosters. Parsed by the admin (and the storefront's booster chunk); the
   * storefront core leaves it raw to stay small.
   */
  boost?: Boosters;
  /** Pack id → southern-hemisphere patch (storefront snapshot only). */
  south?: Record<string, SouthPatch>;
}

/** Context the storefront knows about the current request. */
export interface PageContext {
  /** Shopify `template.name`, e.g. "index", "product", "collection". */
  template: string;
  /** `request.path` */
  path: string;
  /** Shopper country ISO code from `localization.country`. */
  country: string;
  mobile: boolean;
  designMode?: boolean;
}
