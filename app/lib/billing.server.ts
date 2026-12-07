import { computeBillingState, type BillingState } from "@glintfox/core";
import { gql, type AdminGraphql } from "./admin.server";
import { isTestBilling } from "../shopify.server";

const BILLING_QUERY = `#graphql
  query GlintfoxBilling {
    shop { plan { partnerDevelopment } }
    currentAppInstallation {
      id
      app { handle }
      activeSubscriptions { id name status test currentPeriodEnd }
      oneTimePurchases(first: 50, sortKey: CREATED_AT, reverse: true) {
        nodes { id name status createdAt test }
      }
    }
  }`;

interface BillingQuery {
  shop: { plan: { partnerDevelopment: boolean } };
  currentAppInstallation: {
    id: string;
    app?: { handle?: string | null } | null;
    activeSubscriptions: { id: string; name: string; status: string; test: boolean; currentPeriodEnd: string | null }[];
    oneTimePurchases: { nodes: { id: string; name: string; status: string; createdAt: string; test: boolean }[] };
  };
}

export interface BillingInfo extends BillingState {
  installationId: string;
  /** The app's handle on this store, as admin URLs use it ("glintfox", or "glintfox-1" when taken). */
  appHandle?: string;
  subscriptionId?: string;
  /** Charges are test charges: a development store (Shopify can't charge those), or BILLING_TEST / dev mode. */
  test: boolean;
}

/** Fetches charges from Shopify and derives the plan (pure logic in @glintfox/core). */
export async function getBilling(admin: AdminGraphql, now = Date.now()): Promise<BillingInfo> {
  const data = await gql<BillingQuery>(admin, BILLING_QUERY);
  const inst = data.currentAppInstallation;
  // A development store can only take test charges, so they count there. Once a store is
  // transferred to a merchant it stops being a development store and only real charges count.
  const test = isTestBilling() || data.shop?.plan?.partnerDevelopment === true;
  const state = computeBillingState(
    { subscriptions: inst.activeSubscriptions, oneTimePurchases: inst.oneTimePurchases.nodes },
    now,
    test,
  );
  const sub = inst.activeSubscriptions.find((s) => s.name === state.subscriptionName);
  return { ...state, installationId: inst.id, appHandle: inst.app?.handle || undefined, subscriptionId: sub?.id, test };
}

/**
 * Where Shopify sends the merchant after approving a charge. The admin URL needs the
 * app's handle on this store, which Shopify may have suffixed ("glintfox-1"), so the
 * handle from the API wins over the configured one.
 */
export function billingReturnUrl(shop: string, handle?: string): string {
  const store = shop.replace(/\.myshopify\.com$/, "");
  const h = handle || process.env.SHOPIFY_APP_HANDLE || "glintfox";
  return `https://admin.shopify.com/store/${store}/apps/${h}/app/billing?confirmed=1`;
}
