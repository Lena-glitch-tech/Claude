import type { ActionFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { deleteShopData } from "../lib/shop.server";

/**
 * Mandatory compliance webhooks. Glintfox stores no customer personal data:
 * customers/data_request and customers/redact have nothing to return or erase.
 * shop/redact (48h after uninstall) erases everything we hold for the shop.
 */
export const action = async ({ request }: ActionFunctionArgs) => {
  const { topic, shop } = await authenticate.webhook(request);
  if (topic === "SHOP_REDACT") await deleteShopData(shop);
  return new Response();
};
