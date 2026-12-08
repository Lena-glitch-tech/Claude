/** Default App Store link until the listing is live; override with APP_STORE_URL. */
export const DEFAULT_APP_STORE_URL = "https://apps.shopify.com/glintfox";

export const appStoreUrl = () => process.env.APP_STORE_URL || DEFAULT_APP_STORE_URL;
