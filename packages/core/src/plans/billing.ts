/**
 * Pure billing-state logic: turns what the Shopify Billing API reports into
 * the plan the shop is entitled to. No network calls here, so it is easy to
 * test; app/lib/billing.server.ts does the GraphQL and calls into this.
 */
import type { PlanId } from "../types";
import { BILLING, PRICES } from "./plans";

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
  /** Epoch ms when access ends (season pass), 0 = open-ended. */
  expiresAt: number;
  source: "subscription" | "season-pass" | "none";
  subscriptionName?: string;
}

const DAY = 864e5;

/**
 * Season Pass windows stack: buying another pass while one is running adds
 * 60 days to the end of the current one instead of overlapping it.
 */
export function seasonPassExpiry(purchases: OneTimePurchaseInfo[], allowTest: boolean): number {
  const valid = purchases
    .filter((p) => p.name === BILLING.SEASON_PASS && p.status === "ACTIVE" && (allowTest || !p.test))
    .map((p) => Date.parse(p.createdAt))
    .filter((t) => Number.isFinite(t))
    .sort((a, b) => a - b);
  let expiry = 0;
  for (const t of valid) expiry = Math.max(expiry, t) + PRICES.seasonPass.days * DAY;
  return expiry;
}

export function computeBillingState(
  input: { subscriptions: SubscriptionInfo[]; oneTimePurchases: OneTimePurchaseInfo[] },
  now: number,
  allowTest = false,
): BillingState {
  const proNames: string[] = [BILLING.PRO_MONTHLY, BILLING.PRO_ANNUAL];
  const sub = input.subscriptions.find(
    (s) => proNames.includes(s.name) && s.status === "ACTIVE" && (allowTest || !s.test),
  );
  if (sub) return { plan: "pro", expiresAt: 0, source: "subscription", subscriptionName: sub.name };

  const expiry = seasonPassExpiry(input.oneTimePurchases, allowTest);
  if (expiry > now) return { plan: "season", expiresAt: expiry, source: "season-pass" };

  return { plan: "free", expiresAt: 0, source: "none" };
}

export function daysLeft(state: BillingState, now: number): number | null {
  return state.expiresAt ? Math.max(0, Math.ceil((state.expiresAt - now) / DAY)) : null;
}
