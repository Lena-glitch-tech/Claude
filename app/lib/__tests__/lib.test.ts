import { describe, expect, it, vi } from "vitest";

// shopify.server pulls in the Shopify runtime; the helpers under test don't need it.
vi.mock("../../shopify.server", () => ({ isTestBilling: () => true }));
vi.mock("../../db.server", () => ({ default: {} }));

import { badgeText, discountPercent } from "../badges.server";
import { sanitizeStorefrontHtml, storefrontSnapshot } from "../preview.server";

const product = (price: string, compareAt: string | null) => ({
  handle: "p",
  compareAtPriceRange: { maxVariantCompareAtPrice: compareAt ? { amount: compareAt } : null },
  priceRangeV2: { minVariantPrice: { amount: price } },
});

describe("badges", () => {
  it("computes the discount from compare-at price", () => {
    expect(discountPercent(product("70", "100"))).toBe(30);
    expect(discountPercent(product("100", null))).toBe(0);
    expect(discountPercent(product("100", "80"))).toBe(0);
  });
  it("fills {discount} or drops it when not on sale", () => {
    expect(badgeText("{discount} off", product("75", "100"))).toBe("-25% off");
    expect(badgeText("Sale {discount}", product("10", null))).toBe("Sale");
    expect(badgeText("Holiday pick", product("10", null))).toBe("Holiday pick");
  });
});

describe("storefront snapshot", () => {
  const bridge = "https://app.example/glintfox/glintfox-preview.js";
  it("strips scripts, handlers and CSP, and injects base + bridge", () => {
    const html = `<html><head><meta http-equiv="Content-Security-Policy" content="x"><base href="/x"><script>alert(1)</script></head><body onload="evil()"><img src=a.png onerror='x()'><script type="module" src="/t.js"></script ></body></html>`;
    const out = sanitizeStorefrontHtml(html, "https://shop.example/", bridge);
    expect(out).not.toMatch(/alert|evil|onerror|t\.js|Content-Security-Policy|href="\/x"/i);
    expect(out).toContain('<base href="https://shop.example/">');
    expect(out).toContain(`<script src="${bridge}" defer></script>`);
    expect(out.match(/<script/g)).toHaveLength(1);
  });
  it("falls back to the demo store for password pages and errors", async () => {
    const pw = (async () => ({ ok: true, url: "https://s.myshopify.com/password", text: async () => "" })) as unknown as typeof fetch;
    expect(await storefrontSnapshot("s.myshopify.com", "/", bridge, pw)).toMatchObject({ mock: true, reason: "password" });
    const err = (async () => { throw new Error("down"); }) as unknown as typeof fetch;
    expect(await storefrontSnapshot("s.myshopify.com", "/", bridge, err)).toMatchObject({ mock: true, reason: "error" });
  });
  it("never fetches outside the shop", async () => {
    const seen: string[] = [];
    const f = (async (u: string) => { seen.push(u); return { ok: true, url: u, text: async () => "<head></head>" }; }) as unknown as typeof fetch;
    await storefrontSnapshot("s.myshopify.com", "//evil.example/x", bridge, f);
    await storefrontSnapshot("s.myshopify.com", "https://evil.example", bridge, f);
    expect(seen).toEqual(["https://s.myshopify.com/", "https://s.myshopify.com/"]);
  });
});
