import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import db from "../db.server";

/**
 * Shopify removes the app embed, app blocks and app-owned metafields itself on
 * uninstall. We drop sessions now; shop data is erased by shop/redact
 * (48 hours later) so a quick reinstall keeps the merchant's packs.
 */
export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, session, topic } = await authenticate.webhook(request);
  console.log(`[glintfox] ${topic} for ${shop}`);
  if (session) await db.session.deleteMany({ where: { shop } });
  return new Response();
};
