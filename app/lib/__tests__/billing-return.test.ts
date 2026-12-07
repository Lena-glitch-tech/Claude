import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("../../shopify.server", () => ({ isTestBilling: () => true }));

import { billingReturnUrl } from "../billing.server";

describe("billing return URL", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("uses the app's handle on this store, even when Shopify suffixed it", () => {
    vi.stubEnv("SHOPIFY_APP_HANDLE", "glintfox");
    expect(billingReturnUrl("hey-pukeko.myshopify.com", "glintfox-1")).toBe(
      "https://admin.shopify.com/store/hey-pukeko/apps/glintfox-1/app/billing?confirmed=1",
    );
  });

  it("falls back to the configured handle, then glintfox", () => {
    vi.stubEnv("SHOPIFY_APP_HANDLE", "glintfox-dev");
    expect(billingReturnUrl("a.myshopify.com")).toBe("https://admin.shopify.com/store/a/apps/glintfox-dev/app/billing?confirmed=1");
    vi.stubEnv("SHOPIFY_APP_HANDLE", "");
    expect(billingReturnUrl("a.myshopify.com")).toBe("https://admin.shopify.com/store/a/apps/glintfox/app/billing?confirmed=1");
  });
});
