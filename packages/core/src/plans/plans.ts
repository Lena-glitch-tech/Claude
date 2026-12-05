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

  return {
    ...config,
    plan,
    poweredBy: ent.hidePoweredBy ? config.poweredBy : true,
    activePackId,
    schedule,
    packs,
  };
}

/** Human-readable reasons a config exceeds `plan` (admin upgrade prompts). */
export function planViolations(config: FestoonConfig, plan: PlanId): string[] {
  const ent = PLANS[plan];
  const out: string[] = [];
  const live = livePackIds(config);
  if (live.length > ent.maxLivePacks) out.push(`${ent.label} allows ${ent.maxLivePacks} live pack${ent.maxLivePacks === 1 ? "" : "s"} (you have ${live.length}).`);
  if (!ent.scheduling && config.schedule.length) out.push("Scheduling needs the Season Pass or Pro.");
  if (!ent.geo && config.schedule.some((e) => e.countries.length)) out.push("Geo-targeting needs Pro.");
  if (!ent.hidePoweredBy && !config.poweredBy) out.push("Hiding “Powered by Festoon” needs a paid plan.");
  for (const pack of config.packs.filter((p) => live.includes(p.id))) {
    if (!allowsStyle(ent, pack.style)) out.push(`The ${pack.style} style in “${pack.name}” needs a paid plan.`);
    for (const key of ALL_ELEMENTS) {
      if (pack.elements[key].on && !ent.elements.includes(key)) out.push(`The ${key} element in “${pack.name}” needs a paid plan.`);
    }
    if (!ent.uploads && (pack.elements.particles.shape === "custom" || pack.elements.particles.image || pack.elements.corners.image)) {
      out.push(`Custom images in “${pack.name}” need a paid plan.`);
    }
  }
  return out;
}

function structuredCloneish<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}
