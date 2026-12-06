import type { ActionFunctionArgs } from "@remix-run/node";
import { allow } from "../lib/uplift.server";
import { parseStats, pruneStats, recordStats } from "../lib/stats.server";

let prunedAt = 0;

/**
 * Public endpoint for booster numbers, sent by the storefront's booster chunk
 * (only for shoppers who allow analytics). Accepts known event keys for a shop
 * that has numbers on and stores daily counts, never the request's IP address,
 * user agent or any identifier.
 */
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Max-Age": "86400" };

export const loader = () => new Response(null, { status: 204, headers: CORS });

export const action = async ({ request }: ActionFunctionArgs) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method !== "POST") return new Response(null, { status: 405, headers: CORS });
  const body = (await request.text()).slice(0, 401);
  const hit = parseStats(new URL(request.url).searchParams.get("s"), body);
  if (!hit) return new Response(null, { status: 400, headers: CORS });
  // The address is used only as an in-memory rate-limit key and is not stored or logged.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "?";
  if (!allow("st|" + ip + "|" + hit.shop) || !allow("st|" + hit.shop, Date.now(), 6000)) return new Response(null, { status: 429, headers: CORS });
  try {
    await recordStats(hit.shop, hit.keys);
    if (Date.now() - prunedAt > 864e5) {
      prunedAt = Date.now();
      await pruneStats();
    }
  } catch (e) {
    console.warn("[glintfox] booster numbers not recorded", (e as Error).message);
  }
  return new Response(null, { status: 204, headers: CORS });
};
