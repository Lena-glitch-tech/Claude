import type { LoaderFunctionArgs } from "@remix-run/node";
import { authenticate } from "../shopify.server";
import { storefrontSnapshot } from "../lib/preview.server";

/** Storefront snapshot (HTML) for the placement editor. */
export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { session } = await authenticate.admin(request);
  const url = new URL(request.url);
  const path = url.searchParams.get("path") || "/";
  const appUrl = process.env.SHOPIFY_APP_URL || url.origin;
  const snap = await storefrontSnapshot(session.shop, path, `${appUrl}/glintfox/glintfox-preview.js`);
  return Response.json(snap, { headers: { "cache-control": "private, max-age=30" } });
};
