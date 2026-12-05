/**
 * Storefront snapshot for the placement editor. Shopify storefronts refuse to
 * be framed by other origins, so we fetch the public HTML server-side, strip
 * the theme's scripts (and any live Glintfox embed), and hand it to the admin
 * which renders it with `srcDoc` in a sandboxed iframe. Password-protected
 * stores fall back to a built-in demo storefront.
 */
import { miniStoreHtml } from "../components/miniStore";

export interface Snapshot {
  html: string;
  mock: boolean;
  reason?: "password" | "error";
}

export function sanitizeStorefrontHtml(html: string, base: string, bridgeSrc: string): string {
  let out = html
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, "")
    .replace(/<meta[^>]+http-equiv=["']?content-security-policy["']?[^>]*>/gi, "")
    .replace(/<base\b[^>]*>/gi, "")
    .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, "");
  const head = `<base href="${base}">` + `<script src="${bridgeSrc}" defer></script>`;
  out = /<head[^>]*>/i.test(out) ? out.replace(/<head[^>]*>/i, (m) => m + head) : head + out;
  return out;
}

export async function storefrontSnapshot(shopDomain: string, path: string, bridgeSrc: string, fetcher: typeof fetch = fetch): Promise<Snapshot> {
  const safePath = path.startsWith("/") && !path.startsWith("//") ? path : "/";
  const url = `https://${shopDomain}${safePath}`;
  try {
    const res = await fetcher(url, { headers: { "user-agent": "Glintfox-Preview/1.0", accept: "text/html" }, redirect: "follow", signal: AbortSignal.timeout(8000) });
    const finalPath = new URL(res.url || url).pathname;
    if (finalPath.startsWith("/password")) return { html: mock(bridgeSrc), mock: true, reason: "password" };
    if (!res.ok) return { html: mock(bridgeSrc), mock: true, reason: "error" };
    const html = await res.text();
    return { html: sanitizeStorefrontHtml(html, new URL(res.url || url).origin + "/", bridgeSrc), mock: false };
  } catch {
    return { html: mock(bridgeSrc), mock: true, reason: "error" };
  }
}

function mock(bridgeSrc: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script src="${bridgeSrc}" defer></script>
<style>body{margin:0;font-family:system-ui,sans-serif;color:#1a1a1a}</style></head><body>${miniStoreHtml({ full: true })}</body></html>`;
}
