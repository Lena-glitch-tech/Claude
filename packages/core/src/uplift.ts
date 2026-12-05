/**
 * Decoration impact test: compares the add-to-cart rate of shoppers who saw
 * decorations ("d") with a holdout that did not ("h"). Only aggregate daily
 * counts exist; there is no per-shopper data to analyse.
 */

export interface UpliftRow {
  day: string;
  group: string;
  sessions: number;
  atc: number;
}

export interface UpliftGroup {
  sessions: number;
  atc: number;
  /** Add-to-cart rate, 0–1. */
  rate: number;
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
  days: number;
}

/** Minimum sessions per group before any verdict is shown. */
export const UPLIFT_MIN_SESSIONS = 300;
/** Minimum add-to-cart sessions across both groups before any verdict. */
export const UPLIFT_MIN_ATC = 30;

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
  for (const r of rows) if (r.group === g) (sessions += r.sessions), (atc += Math.min(r.atc, r.sessions));
  return { sessions, atc, rate: sessions ? atc / sessions : 0 };
};

export function upliftStats(rows: UpliftRow[]): UpliftResult {
  const h = group(rows, "h");
  const d = group(rows, "d");
  const days = new Set(rows.map((r) => r.day)).size;
  const diff = d.rate - h.rate;
  const se = h.sessions && d.sessions ? Math.sqrt((h.rate * (1 - h.rate)) / h.sessions + (d.rate * (1 - d.rate)) / d.sessions) : 0;
  const pooled = h.sessions + d.sessions ? (h.atc + d.atc) / (h.sessions + d.sessions) : 0;
  const se0 = h.sessions && d.sessions ? Math.sqrt(pooled * (1 - pooled) * (1 / h.sessions + 1 / d.sessions)) : 0;
  const z = se0 ? diff / se0 : 0;
  const p = se0 ? 2 * (1 - normCdf(Math.abs(z))) : 1;
  const enough = h.sessions >= UPLIFT_MIN_SESSIONS && d.sessions >= UPLIFT_MIN_SESSIONS && h.atc + d.atc >= UPLIFT_MIN_ATC && days >= 7;
  return {
    holdout: h,
    decorated: d,
    lift: h.rate ? diff / h.rate : null,
    ci: [diff - 1.96 * se, diff + 1.96 * se],
    p,
    verdict: !enough ? "early" : p >= 0.05 ? "no-difference" : diff > 0 ? "better" : "worse",
    days,
  };
}

/** A new test id ([a-z0-9], as parseBoost accepts). */
export const newTestId = (now = Date.now()) => now.toString(36) + Math.floor(Math.random() * 1296).toString(36);
