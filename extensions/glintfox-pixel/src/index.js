import { register } from "@shopify/web-pixels-extension";

/**
 * Glintfox impact-test pixel. Sends a few tiny requests per session: "v" (a
 * session in the test), "a" (that session added to cart) and "o" (it completed
 * a checkout, with the order total and currency, nothing else about the order).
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

  /** `once`: dedupe key suffix (one visit and one add-to-cart per session; each order once). */
  const send = async (kind, extra = {}, once = "") => {
    const g = await group();
    if (!g) return;
    const key = `glintfox_px_${kind}_${g[0]}${once}`;
    if (await browser.sessionStorage.getItem(key)) return;
    await browser.sessionStorage.setItem(key, "1");
    fetch(endpoint, {
      method: "POST",
      keepalive: true,
      // text/plain keeps this a "simple" request (no CORS preflight).
      body: JSON.stringify({ s: shop, t: g[0], g: g[1], e: kind, ...extra }),
    }).catch(() => {});
  };

  analytics.subscribe("page_viewed", () => send("v"));
  analytics.subscribe("product_added_to_cart", async () => {
    await send("v");
    await send("a");
  });
  analytics.subscribe("checkout_completed", async (event) => {
    const c = event.data?.checkout;
    const total = c?.totalPrice;
    const amount = Number(total?.amount);
    if (!c || !Number.isFinite(amount) || !/^[A-Z]{3}$/.test(total?.currencyCode ?? "")) return;
    const id = String(c.order?.id ?? c.token ?? "").replace(/\W/g, "").slice(-24);
    await send("v");
    await send("o", { m: Math.round(amount * 100), c: total.currencyCode }, "_" + id);
  });
});
