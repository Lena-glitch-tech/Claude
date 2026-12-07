import "@shopify/shopify-app-remix/adapters/node";
import { ApiVersion, AppDistribution, BillingInterval, shopifyApp } from "@shopify/shopify-app-remix/server";
import type { BillingConfigOneTimePlan, BillingConfigSubscriptionLineItemPlan } from "@shopify/shopify-api";
import { PrismaSessionStorage } from "@shopify/shopify-app-session-storage-prisma";
import { BILLING, PRICES } from "@glintfox/core";
import prisma from "./db.server";

export const API_VERSION = ApiVersion.October26;

/**
 * Billing API plans. Pure entitlement logic lives in @glintfox/core (plans.ts);
 * these names must match core's BILLING constants. Charges from the first price
 * list (core's LEGACY_BILLING) are not offered any more: Shopify keeps billing
 * them at their approved price, and core still reads them.
 */
const oneTime = (p: { amount: number; currencyCode: string }): BillingConfigOneTimePlan => ({
  amount: p.amount,
  currencyCode: p.currencyCode,
  interval: BillingInterval.OneTime,
});
const recurring = (
  p: { amount: number; currencyCode: string; trialDays: number },
  interval: BillingInterval.Every30Days | BillingInterval.Annual,
): BillingConfigSubscriptionLineItemPlan => ({
  trialDays: p.trialDays,
  lineItems: [{ amount: p.amount, currencyCode: p.currencyCode, interval }],
});
export const billingConfig = {
  [BILLING.HOLIDAY_PASS]: oneTime(PRICES.holidayPass),
  [BILLING.DECOR_MONTHLY]: recurring(PRICES.decorMonthly, BillingInterval.Every30Days),
  [BILLING.DECOR_ANNUAL]: recurring(PRICES.decorAnnual, BillingInterval.Annual),
  [BILLING.GROWTH_MONTHLY]: recurring(PRICES.growthMonthly, BillingInterval.Every30Days),
  [BILLING.GROWTH_ANNUAL]: recurring(PRICES.growthAnnual, BillingInterval.Annual),
};

const shopify = shopifyApp({
  apiKey: process.env.SHOPIFY_API_KEY,
  apiSecretKey: process.env.SHOPIFY_API_SECRET || "",
  apiVersion: API_VERSION,
  scopes: process.env.SCOPES?.split(","),
  appUrl: process.env.SHOPIFY_APP_URL || "",
  authPathPrefix: "/auth",
  sessionStorage: new PrismaSessionStorage(prisma),
  distribution: AppDistribution.AppStore,
  billing: billingConfig,
  future: {
    unstable_newEmbeddedAuthStrategy: true,
    expiringOfflineAccessTokens: true,
  },
  ...(process.env.SHOP_CUSTOM_DOMAIN ? { customShopDomains: [process.env.SHOP_CUSTOM_DOMAIN] } : {}),
});

export default shopify;
export const addDocumentResponseHeaders = shopify.addDocumentResponseHeaders;
export const authenticate = shopify.authenticate;
export const unauthenticated = shopify.unauthenticated;
export const login = shopify.login;
export const registerWebhooks = shopify.registerWebhooks;
export const sessionStorage = shopify.sessionStorage;

/** Test charges everywhere when BILLING_TEST=true or outside production. Development stores
 * also get test charges, decided per store in getBilling (billing.server.ts). */
export const isTestBilling = () => process.env.BILLING_TEST === "true" || process.env.NODE_ENV !== "production";
