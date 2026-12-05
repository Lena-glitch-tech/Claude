import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate, unauthenticated } from "../shopify.server";
import db from "../db.server";
import { publish } from "../lib/publish.server";

interface ChargePayload {
  app_subscription?: { admin_graphql_api_id: string; name: string; status: string; updated_at?: string };
  app_purchase_one_time?: { admin_graphql_api_id: string; name: string; status: string; updated_at?: string };
}

/**
 * APP_SUBSCRIPTIONS_UPDATE and APP_PURCHASES_ONE_TIME_UPDATE: record the event
 * and republish so the storefront snapshot carries the new plan (e.g. a
 * cancelled subscription drops paid styles without the merchant opening the app).
 */
export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, topic, payload, webhookId } = await authenticate.webhook(request);
  const p = payload as ChargePayload;
  const charge = p.app_subscription ?? p.app_purchase_one_time;
  if (charge) {
    await db.billingEvent.upsert({
      where: { id: webhookId },
      create: { id: webhookId, shop, topic, name: charge.name, status: charge.status, createdAt: new Date(charge.updated_at ?? Date.now()) },
      update: {},
    });
  }
  try {
    const { admin } = await unauthenticated.admin(shop);
    await publish(admin, shop);
  } catch (e) {
    // No offline session (e.g. already uninstalled) — nothing to update.
    console.warn(`[glintfox] could not republish after ${topic} for ${shop}`, e);
  }
  return new Response();
};
