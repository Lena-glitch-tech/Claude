import { writeFileSync } from "node:fs";
import { createElement as h } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { AppProvider } from "@shopify/polaris";
import polarisEn from "@shopify/polaris/locales/en.json";
import { BILLING, LEGACY_BILLING, type BillingState } from "@glintfox/core";
import { I18nProvider } from "../../i18n";
import { en } from "../../i18n/en";
import { MESSAGES } from "../../i18n/messages";

let data: unknown;
vi.mock("@remix-run/react", () => ({
  useLoaderData: () => data,
  useFetcher: () => ({ state: "idle", formData: undefined, submit: () => {} }),
}));
vi.mock("../../shopify.server", () => ({ authenticate: {}, isTestBilling: () => true }));
vi.mock("../billing.server", () => ({ getBilling: async () => ({}) }));
vi.mock("../publish.server", () => ({ publish: async () => ({}) }));

const { default: Billing } = await import("../../routes/app.billing");

function render(billing: BillingState, lang: "en" | "de" = "en", daysLeft: number | null = null) {
  data = { billing, daysLeft, confirmed: false, test: false };
  const messages = lang === "en" ? en : MESSAGES[lang];
  return renderToStaticMarkup(h(AppProvider, { i18n: polarisEn }, h(I18nProvider, { lang, messages, children: h(Billing) })));
}
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ");

describe("Plans page", () => {
  it("free shop: four plans, every price, buy buttons", () => {
    const t = text(render({ plan: "free", expiresAt: 0, source: "none" }));
    for (const s of ["Free", "Holiday Pass", "Decor", "Growth", "$14.99", "one-time · 120 days", "$5.99/mo", "or $49/yr", "$19.99/mo", "or $199/yr"]) expect(t).toContain(s);
    expect(t).toContain("Get the Holiday Pass");
    expect(t).toContain("Yearly — save 32%");
    expect(t).toContain("Yearly — save 17%");
    expect(t.match(/Start monthly trial/g)).toHaveLength(2);
    expect(t).not.toContain("Cancel subscription");
  });

  it("Holiday Pass: days left and Add 120 days", () => {
    const t = text(render({ plan: "holiday", expiresAt: Date.now() + 30 * 864e5, source: "pass" }, "en", 30));
    expect(t).toContain("30 days left. Buying again adds another 120 days.");
    expect(t).toContain("Add 120 days");
  });

  it("Decor subscriber: cancel on Decor, switch buttons on Growth, no pass", () => {
    const t = text(render({ plan: "decor", expiresAt: 0, source: "subscription", subscriptionName: BILLING.DECOR_MONTHLY }));
    expect(t).toContain("Billed as Decor Monthly.");
    expect(t).toContain("Cancel subscription");
    expect(t).toContain("Monthly");
    expect(t).not.toContain("Start monthly trial");
    expect(t).not.toContain("Get the Holiday Pass");
  });

  it("earlier Pro subscriber sees Growth with their kept price", () => {
    const t = text(render({ plan: "growth", expiresAt: 0, source: "subscription", subscriptionName: LEGACY_BILLING.PRO_ANNUAL }));
    expect(t).toContain("You keep your earlier price (Pro Annual) with everything in Growth.");
  });

  it("renders in German with the same plan names", () => {
    const html = render({ plan: "free", expiresAt: 0, source: "none" }, "de");
    const t = text(html);
    expect(t).toContain("Holiday Pass holen");
    expect(t).toContain("Jährlich – 32 % sparen");
    // PLANS_PAGE_HTML=path writes a page for a visual check.
    if (process.env.PLANS_PAGE_HTML) writeFileSync(process.env.PLANS_PAGE_HTML, render({ plan: "decor", expiresAt: 0, source: "subscription", subscriptionName: BILLING.DECOR_ANNUAL }));
  });
});
