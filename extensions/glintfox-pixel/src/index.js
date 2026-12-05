import { register } from "@shopify/web-pixels-extension";

/**
 * Glintfox impact-test pixel. Sends at most two tiny requests per session:
 * "v" (a session in the test) and "a" (that session added to cart).
 * Shopify only runs this pixel with the shopper's analytics consent.
 */
register(({ analytics, browser, init, settings }) => {
  const endpoint = settings.endpoint;
  const shop = init.data?.shop?.myshopifyDomain;
  if (!endpoint || !/^https:\/\//.test(endpoint) || !shop) return;

  /** "<test id>:<h|d>" from the storefront, or null when the shopper is not in a test. */
  const group = async () => {
    const v = await browser.localStorage.getItem("glintfox_ab");
    return v && /^[a-z0-9]{1,16}:[hd]$/.test(v) ? v.split(":") : null;
  };

  const send = async (kind) => {
    const g = await group();
    if (!g) return;
    const key = `glintfox_px_${kind}_${g[0]}`;
    if (await browser.sessionStorage.getItem(key)) return; // once per session
    await browser.sessionStorage.setItem(key, "1");
    fetch(endpoint, {
      method: "POST",
      keepalive: true,
      // text/plain keeps this a "simple" request (no CORS preflight).
      body: JSON.stringify({ s: shop, t: g[0], g: g[1], e: kind }),
    }).catch(() => {});
  };

  analytics.subscribe("page_viewed", () => send("v"));
  analytics.subscribe("product_added_to_cart", async () => {
    await send("v");
    await send("a");
  });
});
