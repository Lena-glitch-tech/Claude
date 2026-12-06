/**
 * Pure billing-state logic: turns what the Shopify Billing API reports into
 * the plan the shop is entitled to. No network calls here, so it is easy to
 * test; app/lib/billing.server.ts does the GraphQL and calls into this.
 */
import type { PlanId } from "../types";
import { PASS_DAYS, SUBSCRIPTION_PLANS } from "./plans";

export interface SubscriptionInfo {
  name: string;
  status: string; // ACTIVE, CANCELLED, DECLINED, EXPIRED, FROZEN, PENDING, ACCEPTED
  test?: boolean;
  currentPeriodEnd?: string | null;
}

export interface OneTimePurchaseInfo {
  name: string;
  status: string; // ACTIVE, DECLINED, EXPIRED, PENDING
  createdAt: string;
  test?: boolean;
}

export interface BillingState {
  plan: PlanId;
  /** Epoch ms when access ends (Holiday Pass), 0 = open-ended. */
  expiresAt: number;
  source: "subscription" | "pass" | "none";
  subscriptionName?: string;
}

const DAY = 864e5;

/**
 * Pass windows stack: buying another pass while one is running adds its days
 * to the end of the current one instead of overlapping it. Counts Holiday
 * Passes (120 days) and the earlier Season Passes (60 days).
 */
export function passExpiry(purchases: OneTimePurchaseInfo[], allowTest: boolean): number {
  const valid = purchases
    .filter((p) => PASS_DAYS[p.name] && p.status === "ACTIVE" && (allowTest || !p.test))
    .map((p) => ({ t: Date.parse(p.createdAt), days: PASS_DAYS[p.name] }))
    .filter((p) => Number.isFinite(p.t))
    .sort((a, b) => a.t - b.t);
  let expiry = 0;
  for (const p of valid) expiry = Math.max(expiry, p.t) + p.days * DAY;
  return expiry;
}

const RANK: Record<PlanId, number> = { free: 0, holiday: 1, decor: 2, growth: 3 };

export function computeBillingState(
  input: { subscriptions: SubscriptionInfo[]; oneTimePurchases: OneTimePurchaseInfo[] },
  now: number,
  allowTest = false,
): BillingState {
  // Shopify allows one active subscription per app; if two ever show (mid-switch), the higher plan wins.
  const sub = input.subscriptions
    .filter((s) => SUBSCRIPTION_PLANS[s.name] && s.status === "ACTIVE" && (allowTest || !s.test))
    .sort((a, b) => RANK[SUBSCRIPTION_PLANS[b.name]] - RANK[SUBSCRIPTION_PLANS[a.name]])[0];
  if (sub) return { plan: SUBSCRIPTION_PLANS[sub.name], expiresAt: 0, source: "subscription", subscriptionName: sub.name };

  const expiry = passExpiry(input.oneTimePurchases, allowTest);
  if (expiry > now) return { plan: "holiday", expiresAt: expiry, source: "pass" };

  return { plan: "free", expiresAt: 0, source: "none" };
}

export function daysLeft(state: BillingState, now: number): number | null {
  return state.expiresAt ? Math.max(0, Math.ceil((state.expiresAt - now) / DAY)) : null;
}
