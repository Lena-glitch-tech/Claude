import type { LoaderFunctionArgs } from "@remix-run/node";
import { redirect } from "@remix-run/node";
import landing from "../../../public/site/index.html?raw";

/** Default App Store link until the listing is live; override with APP_STORE_URL. */
const APP_STORE_URL = "https://apps.shopify.com/glintfox";

/**
 * Public files are served with a one-year immutable cache, so the page's own CSS and
 * JS are linked with the build's content hash and each deploy fetches them fresh.
 */
const SITE_VERSION = typeof __SITE_VERSION__ === "string" ? __SITE_VERSION__ : "dev";

const escapeAttr = (s: string) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** Fills the landing page's placeholders: the public origin (for share previews) and the App Store link. */
export function renderLanding(origin: string, appStoreUrl = process.env.APP_STORE_URL || APP_STORE_URL, version = SITE_VERSION) {
  return landing
    .replaceAll("%ORIGIN%", escapeAttr(origin.replace(/\/$/, "")))
    .replaceAll("%APP_STORE_URL%", escapeAttr(appStoreUrl))
    .replace(/((?:src|href)="\/site\/[^"?#]+\.(?:css|js))"/g, `$1?v=${version}"`);
}

/**
 * The bare app URL. Shopify opens the app with ?shop=…, which goes straight to the
 * embedded admin; anyone else gets the public landing page (public/site/).
 */
export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  if (url.searchParams.get("shop")) throw redirect(`/app?${url.searchParams.toString()}`);
  const origin = process.env.SHOPIFY_APP_URL || url.origin;
  return new Response(renderLanding(origin), {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "public, max-age=300",
      "X-Content-Type-Options": "nosniff",
      "Referrer-Policy": "strict-origin-when-cross-origin",
    },
  });
};
