import { type FestoonConfig, type PackElements, type PlanId, type Style } from "../types";

/** Billing plan names as registered with the Shopify Billing API. */
export const BILLING = {
  SEASON_PASS: "Season Pass",
  PRO_MONTHLY: "Pro Monthly",
  PRO_ANNUAL: "Pro Annual",
} as const;

export const PRICES = {
  seasonPass: { amount: 9.99, currencyCode: "USD", days: 60 },
  proMonthly: { amount: 4.99, currencyCode: "USD", trialDays: 7 },
  proAnnual: { amount: 39, currencyCode: "USD", trialDays: 7 },
} as const;

export type ElementKey = keyof PackElements;

export interface Entitlements {
  id: PlanId;
  label: string;
  /** Styles the plan may use; null = every style. */
  styles: readonly Style[] | null;
  /** Distinct packs that may be live (manual + scheduled). */
  maxLivePacks: number;
  elements: readonly ElementKey[];
  scheduling: boolean;
  geo: boolean;
  uploads: boolean;
  hidePoweredBy: boolean;
  /** Free-shipping lights, catch-a-deal, advent calendar, delivery deadlines. */
  boosters: boolean;
  /** Decorated vs. undecorated comparison. */
  uplift: boolean;
}

const ALL_ELEMENTS: ElementKey[] = ["particles", "header", "corners", "hero", "ribbon", "badges", "cursor", "sound"];

export const PLANS: Record<PlanId, Entitlements> = {
  free: {
    id: "free",
    label: "Free",
    styles: ["flat", "doodle", "minimal"],
    maxLivePacks: 1,
    elements: ["particles", "header", "corners"],
    scheduling: false,
    geo: false,
    uploads: false,
    hidePoweredBy: false,
    boosters: false,
    uplift: false,
  },
  season: {
    id: "season",
    label: "Season Pass",
    styles: null,
    maxLivePacks: 10,
    elements: ALL_ELEMENTS,
    scheduling: true,
    geo: false,
    uploads: true,
    hidePoweredBy: true,
    boosters: true,
    uplift: false,
  },
  pro: {
    id: "pro",
    label: "Pro",
    styles: null,
    maxLivePacks: 50,
    elements: ALL_ELEMENTS,
    scheduling: true,
    geo: true,
    uploads: true,
    hidePoweredBy: true,
    boosters: true,
    uplift: true,
  },
};

const allowsStyle = (ent: Entitlements, style: Style) => !ent.styles || ent.styles.includes(style);

export const can = {
  useStyle: (plan: PlanId, style: Style) => allowsStyle(PLANS[plan], style),
  useElement: (plan: PlanId, el: ElementKey) => PLANS[plan].elements.includes(el),
  schedule: (plan: PlanId) => PLANS[plan].scheduling,
  geo: (plan: PlanId) => PLANS[plan].geo,
  upload: (plan: PlanId) => PLANS[plan].uploads,
  hidePoweredBy: (plan: PlanId) => PLANS[plan].hidePoweredBy,
  boosters: (plan: PlanId) => PLANS[plan].boosters,
  uplift: (plan: PlanId) => PLANS[plan].uplift,
};

/** The plan the storefront should apply right now (season pass expiry is enforced client-side too). */
export function planAt(config: Pick<FestoonConfig, "plan" | "planExpiresAt">, now: number): PlanId {
  if (config.plan !== "free" && config.planExpiresAt > 0 && now >= config.planExpiresAt) return "free";
  return config.plan;
}

/** Pack ids that are live: the manual pack plus every scheduled pack, in order of first use. */
export function livePackIds(config: Pick<FestoonConfig, "activePackId" | "schedule">): string[] {
  const ids: string[] = [];
  if (config.activePackId) ids.push(config.activePackId);
  for (const e of config.schedule) if (!ids.includes(e.packId)) ids.push(e.packId);
  return ids;
}

/**
 * Returns a copy of `config` downgraded to what `plan` allows. Used when
 * publishing, and by the storefront when a season pass has expired, so
 * decorations degrade gracefully instead of disappearing or staying paid.
 */
export function enforcePlan(config: FestoonConfig, plan: PlanId): FestoonConfig {
  const ent = PLANS[plan];
  const allowed = new Set(livePackIds(config).slice(0, ent.maxLivePacks));
  let schedule = ent.scheduling ? config.schedule.filter((e) => allowed.has(e.packId)) : [];
  if (!ent.geo) schedule = schedule.filter((e) => e.countries.length === 0);
  const activePackId = config.activePackId && allowed.has(config.activePackId) ? config.activePackId : null;

  const packs = config.packs.map((pack) => {
    const el = structuredCloneish(pack.elements);
    for (const key of ALL_ELEMENTS) if (!ent.elements.includes(key)) el[key].on = false;
    if (!ent.uploads) {
      if (el.particles.shape === "custom") el.particles.shape = "snow";
      el.particles.image = "";
      el.corners.image = "";
    }
    return { ...pack, style: !ent.styles || ent.styles.includes(pack.style) ? pack.style : ent.styles[0], elements: el };
  });

  const b = config.boost;
  const boost = b && {
    ...b,
    freeShip: { ...b.freeShip, on: b.freeShip.on && ent.boosters },
    catch: { ...b.catch, on: b.catch.on && ent.boosters },
    advent: { ...b.advent, on: b.advent.on && ent.boosters },
    deadlines: { ...b.deadlines, on: b.deadlines.on && ent.boosters },
    uplift: { ...b.uplift, on: b.uplift.on && ent.uplift },
  };

  return {
    ...config,
    plan,
    poweredBy: ent.hidePoweredBy ? config.poweredBy : true,
    activePackId,
    schedule,
    packs,
    ...(boost ? { boost } : {}),
  };
}

/**
 * Why a config exceeds `plan`, as codes the admin translates
 * (`k` names the reason, `v` fills its placeholders).
 */
export interface PlanIssue {
  k: "packs" | "schedule" | "geo" | "credit" | "style" | "element" | "uploads" | "boosters" | "uplift";
  v?: Record<string, string | number>;
}

export function planIssues(config: FestoonConfig, plan: PlanId): PlanIssue[] {
  const ent = PLANS[plan];
  const out: PlanIssue[] = [];
  const live = livePackIds(config);
  if (live.length > ent.maxLivePacks) out.push({ k: "packs", v: { plan, max: ent.maxLivePacks, count: live.length } });
  if (!ent.scheduling && config.schedule.length) out.push({ k: "schedule" });
  if (!ent.geo && config.schedule.some((e) => e.countries.length)) out.push({ k: "geo" });
  if (!ent.hidePoweredBy && !config.poweredBy) out.push({ k: "credit" });
  const b = config.boost;
  if (b && !ent.boosters && (b.freeShip.on || b.catch.on || b.advent.on || b.deadlines.on)) out.push({ k: "boosters" });
  if (b && !ent.uplift && b.uplift.on) out.push({ k: "uplift" });
  for (const pack of config.packs.filter((p) => live.includes(p.id))) {
    if (!allowsStyle(ent, pack.style)) out.push({ k: "style", v: { style: pack.style, pack: pack.name } });
    for (const key of ALL_ELEMENTS) {
      if (pack.elements[key].on && !ent.elements.includes(key)) out.push({ k: "element", v: { element: key, pack: pack.name } });
    }
    if (!ent.uploads && (pack.elements.particles.shape === "custom" || pack.elements.particles.image || pack.elements.corners.image)) {
      out.push({ k: "uploads", v: { pack: pack.name } });
    }
  }
  return out;
}

/** The same reasons in English (logs and tests). */
export function planViolations(config: FestoonConfig, plan: PlanId): string[] {
  return planIssues(config, plan).map(({ k, v = {} }) => {
    switch (k) {
      case "packs":
        return `${PLANS[v.plan as PlanId].label} allows ${v.max} live pack${v.max === 1 ? "" : "s"} (you have ${v.count}).`;
      case "schedule":
        return "Scheduling needs the Season Pass or Pro.";
      case "geo":
        return "Geo-targeting needs Pro.";
      case "credit":
        return "Hiding “Powered by Festoon” needs a paid plan.";
      case "style":
        return `The ${v.style} style in “${v.pack}” needs a paid plan.`;
      case "element":
        return `The ${v.element} element in “${v.pack}” needs a paid plan.`;
      case "boosters":
        return "Boosters need the Season Pass or Pro.";
      case "uplift":
        return "The decoration impact test needs Pro.";
      default:
        return `Custom images in “${v.pack}” need a paid plan.`;
    }
  });
}

function structuredCloneish<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}
