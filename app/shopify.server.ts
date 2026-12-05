import "@shopify/shopify-app-remix/adapters/node";
import { ApiVersion, AppDistribution, BillingInterval, shopifyApp } from "@shopify/shopify-app-remix/server";
import type { BillingConfigOneTimePlan, BillingConfigSubscriptionLineItemPlan } from "@shopify/shopify-api";
import { PrismaSessionStorage } from "@shopify/shopify-app-session-storage-prisma";
import { BILLING, PRICES } from "@glintfox/core";
import prisma from "./db.server";

export const API_VERSION = ApiVersion.October26;

/**
 * Billing API plans. Pure entitlement logic lives in @glintfox/core (plans.ts);
 * these names must match core's BILLING constants.
 */
const seasonPass: BillingConfigOneTimePlan = {
    amount: PRICES.seasonPass.amount,
    currencyCode: PRICES.seasonPass.currencyCode,
    interval: BillingInterval.OneTime,
};
const proMonthly: BillingConfigSubscriptionLineItemPlan = {
    trialDays: PRICES.proMonthly.trialDays,
    lineItems: [{ amount: PRICES.proMonthly.amount, currencyCode: PRICES.proMonthly.currencyCode, interval: BillingInterval.Every30Days }],
};
const proAnnual: BillingConfigSubscriptionLineItemPlan = {
    trialDays: PRICES.proAnnual.trialDays,
    lineItems: [{ amount: PRICES.proAnnual.amount, currencyCode: PRICES.proAnnual.currencyCode, interval: BillingInterval.Annual }],
};
export const billingConfig = {
  [BILLING.SEASON_PASS]: seasonPass,
  [BILLING.PRO_MONTHLY]: proMonthly,
  [BILLING.PRO_ANNUAL]: proAnnual,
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

/** Test charges on development stores and when BILLING_TEST=true. */
export const isTestBilling = () => process.env.BILLING_TEST === "true" || process.env.NODE_ENV !== "production";
