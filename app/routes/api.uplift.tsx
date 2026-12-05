import type { ActionFunctionArgs } from "@remix-run/node";
import { allow, parseHit, pruneUplift, recordHit } from "../lib/uplift.server";

let prunedAt = 0;

/**
 * Public endpoint for the impact-test web pixel. Accepts only well-formed
 * aggregate hits for a shop whose impact test with that id is running.
 * Stores counts, never the request's IP address, user agent or any identifier.
 */
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Max-Age": "86400" };

export const loader = () => new Response(null, { status: 204, headers: CORS });

export const action = async ({ request }: ActionFunctionArgs) => {
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
  if (request.method !== "POST") return new Response(null, { status: 405, headers: CORS });
  const body = (await request.text()).slice(0, 301);
  const hit = parseHit(body);
  if (!hit) return new Response(null, { status: 400, headers: CORS });
  // The address is used only as an in-memory rate-limit key and is not stored or logged.
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "?";
  if (!allow(ip + "|" + hit.shop) || !allow(hit.shop, Date.now(), 6000)) return new Response(null, { status: 429, headers: CORS });
  try {
    await recordHit(hit);
    // Retention: delete rows older than 13 months, at most once a day per server.
    if (Date.now() - prunedAt > 864e5) {
      prunedAt = Date.now();
      await pruneUplift();
    }
  } catch (e) {
    console.warn("[glintfox] uplift hit not recorded", (e as Error).message);
  }
  return new Response(null, { status: 204, headers: CORS });
};
