import { computeBillingState, type BillingState } from "@glintfox/core";
import { gql, type AdminGraphql } from "./admin.server";
import { isTestBilling } from "../shopify.server";

const BILLING_QUERY = `#graphql
  query GlintfoxBilling {
    currentAppInstallation {
      id
      activeSubscriptions { id name status test currentPeriodEnd }
      oneTimePurchases(first: 50, sortKey: CREATED_AT, reverse: true) {
        nodes { id name status createdAt test }
      }
    }
  }`;

interface BillingQuery {
  currentAppInstallation: {
    id: string;
    activeSubscriptions: { id: string; name: string; status: string; test: boolean; currentPeriodEnd: string | null }[];
    oneTimePurchases: { nodes: { id: string; name: string; status: string; createdAt: string; test: boolean }[] };
  };
}

export interface BillingInfo extends BillingState {
  installationId: string;
  subscriptionId?: string;
}

/** Fetches charges from Shopify and derives the plan (pure logic in @glintfox/core). */
export async function getBilling(admin: AdminGraphql, now = Date.now()): Promise<BillingInfo> {
  const data = await gql<BillingQuery>(admin, BILLING_QUERY);
  const inst = data.currentAppInstallation;
  const state = computeBillingState(
    { subscriptions: inst.activeSubscriptions, oneTimePurchases: inst.oneTimePurchases.nodes },
    now,
    isTestBilling(),
  );
  const sub = inst.activeSubscriptions.find((s) => s.name === state.subscriptionName);
  return { ...state, installationId: inst.id, subscriptionId: sub?.id };
}
