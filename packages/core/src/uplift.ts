/**
 * Decoration impact test: compares shoppers who saw decorations ("d") with a
 * holdout that did not ("h"): add-to-cart rate, order rate and revenue per
 * visit. Only aggregate daily counts exist; there is no per-shopper data.
 */

export interface UpliftRow {
  day: string;
  group: string;
  sessions: number;
  atc: number;
  /** Completed checkouts (all currencies). */
  orders?: number;
  /** Revenue in cents of the shop currency, from the `valued` orders paid in it. */
  revenue?: number;
  /** Orders whose value is in `revenue`. */
  valued?: number;
}

export interface UpliftGroup {
  sessions: number;
  atc: number;
  /** Add-to-cart rate, 0–1. */
  rate: number;
  orders: number;
  /** Orders per visit, 0–1. */
  cr: number;
  /** Average order value (shop currency, cents), 0 without valued orders. */
  aov: number;
  /** Revenue per visit (cents): order rate × average order value, so orders in other currencies still count. */
  rpv: number;
}

export interface UpliftResult {
  holdout: UpliftGroup;
  decorated: UpliftGroup;
  /** Relative change of the decorated rate over the holdout rate (0.05 = +5 %), null without holdout add-to-carts. */
  lift: number | null;
  /** 95 % confidence interval of the absolute rate difference (decorated − holdout). */
  ci: [number, number];
  /** Two-sided p-value of a two-proportion z-test. */
  p: number;
  /** "early": too little data to say anything. "no-difference" / "better" / "worse" otherwise. */
  verdict: "early" | "no-difference" | "better" | "worse";
  /** The same test on orders per visit ("early" until there are enough orders). */
  orderLift: number | null;
  orderVerdict: "early" | "no-difference" | "better" | "worse";
  /** Relative change of revenue per visit, null without holdout revenue. */
  rpvLift: number | null;
  days: number;
}

/** Minimum sessions per group before any verdict is shown. */
export const UPLIFT_MIN_SESSIONS = 300;
/** Minimum add-to-cart sessions across both groups before any verdict. */
export const UPLIFT_MIN_ATC = 30;
/** Minimum orders across both groups before the order verdict. */
export const UPLIFT_MIN_ORDERS = 30;

/** Standard normal CDF (Abramowitz–Stegun 7.1.26, error < 1.5e-7). */
export function normCdf(z: number): number {
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - ((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return z >= 0 ? (1 + y) / 2 : (1 - y) / 2;
}

const group = (rows: UpliftRow[], g: string): UpliftGroup => {
  let sessions = 0;
  let atc = 0;
  let orders = 0;
  let revenue = 0;
  let valued = 0;
  for (const r of rows) {
    if (r.group !== g) continue;
    sessions += r.sessions;
    atc += Math.min(r.atc, r.sessions);
    orders += Math.min(r.orders ?? 0, r.sessions);
    revenue += r.revenue ?? 0;
    valued += r.valued ?? 0;
  }
  const cr = sessions ? orders / sessions : 0;
  const aov = valued ? revenue / valued : 0;
  return { sessions, atc, rate: sessions ? atc / sessions : 0, orders, cr, aov, rpv: cr * aov };
};

/** Two-proportion z-test: p-value and the 95 % interval of the difference b − a. */
function ztest(na: number, xa: number, nb: number, xb: number): { p: number; ci: [number, number] } {
  const ra = na ? xa / na : 0;
  const rb = nb ? xb / nb : 0;
  const diff = rb - ra;
  const se = na && nb ? Math.sqrt((ra * (1 - ra)) / na + (rb * (1 - rb)) / nb) : 0;
  const pooled = na + nb ? (xa + xb) / (na + nb) : 0;
  const se0 = na && nb ? Math.sqrt(pooled * (1 - pooled) * (1 / na + 1 / nb)) : 0;
  return { p: se0 ? 2 * (1 - normCdf(Math.abs(diff / se0))) : 1, ci: [diff - 1.96 * se, diff + 1.96 * se] };
}

export function upliftStats(rows: UpliftRow[]): UpliftResult {
  const h = group(rows, "h");
  const d = group(rows, "d");
  const days = new Set(rows.map((r) => r.day)).size;
  const diff = d.rate - h.rate;
  const { p, ci } = ztest(h.sessions, h.atc, d.sessions, d.atc);
  const visits = h.sessions >= UPLIFT_MIN_SESSIONS && d.sessions >= UPLIFT_MIN_SESSIONS && days >= 7;
  const enough = visits && h.atc + d.atc >= UPLIFT_MIN_ATC;
  const o = ztest(h.sessions, h.orders, d.sessions, d.orders);
  const verdict = (ok: boolean, pv: number, dv: number) => (!ok ? "early" : pv >= 0.05 ? "no-difference" : dv > 0 ? "better" : "worse") as UpliftResult["verdict"];
  return {
    holdout: h,
    decorated: d,
    lift: h.rate ? diff / h.rate : null,
    ci,
    p,
    verdict: verdict(enough, p, diff),
    orderLift: h.cr ? (d.cr - h.cr) / h.cr : null,
    orderVerdict: verdict(visits && h.orders + d.orders >= UPLIFT_MIN_ORDERS, o.p, d.cr - h.cr),
    rpvLift: h.rpv ? (d.rpv - h.rpv) / h.rpv : null,
    days,
  };
}

/** A new test id ([a-z0-9], as parseBoost accepts). */
export const newTestId = (now = Date.now()) => now.toString(36) + Math.floor(Math.random() * 1296).toString(36);
