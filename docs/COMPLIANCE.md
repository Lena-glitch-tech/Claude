# Compliance audit

Last reviewed: 5 December 2026. **This is an engineering audit, not legal advice.** No software or document makes a business "lawsuit-proof". This audit lowers the risk by checking what the code really does against the main rules. It also lists what still needs a person, and above all a qualified lawyer in the country where you register the business.

## 1. What was checked and changed

### Shopify platform rules

| Rule | Status |
|---|---|
| Storefront changes only through a theme app extension, with no theme code edits | ✅ App embed and app blocks only; uninstalling removes everything |
| Mandatory compliance webhooks (`customers/data_request`, `customers/redact`, `shop/redact`) | ✅ `app/routes/webhooks.compliance.tsx`; `shop/redact` deletes every table, including the new `UpliftDaily` |
| Billing through the Shopify Billing API | ✅ `app/lib/billing.server.ts` |
| App Store requirement 5.1.4: app branding on storefronts limited to standard attribution; no self-promotion through theme extensions | ⚠️→✅ **Fixed.** The Free plan used to force a "✦ Glintfox" link to the App Store listing on every storefront. The credit is now off by default on every plan, plain text with no link, at most 24 px tall, and no longer a paid feature |
| Least-privilege scopes | ✅ Each scope is explained in `shopify.app.toml`. `write_pixels` and `read_customer_events` exist only for the optional impact test; the pixel is created only while a test runs and deleted otherwise |
| Protected customer data | ✅ Not requested and not needed. The pixel subscribes to `page_viewed` and `product_added_to_cart` only, never reads `init.data.customer`, and sends no PII. **In the Partner Dashboard, declare that the app does not use protected customer data** |
| Privacy policy URL in the listing | ✅ `/legal/privacy` (public, no login) |

### Privacy (GDPR, UK GDPR, ePrivacy/PECR, Swiss FADP, CCPA/CPRA)

| Rule | Status |
|---|---|
| Data minimisation | ✅ Merchant data only. Offline tokens only, so no staff names or emails. No shopper data on our servers except aggregated impact-test counts |
| Cookies and device storage (ePrivacy Art. 5(3)) | ✅ No storefront cookies. Functional `localStorage` keys are set only after a shopper action (strictly necessary). The analytics key `glintfox_ab` is set only after consent through Shopify's Customer Privacy API and removed when consent is withdrawn. Two layers enforce this: our script, and Shopify itself, because the pixel declares `analytics = true` |
| A test checks the disclosure against the code | ✅ `app/lib/__tests__/legal.test.ts` fails if the storefront writes a storage key that `storage.md` does not list |
| Equal treatment in the A/B test | ⚠️→✅ **Fixed.** The holdout group also lost the boosters, so it missed discount codes. Now only decorations differ; offers are the same for everyone |
| IP addresses | ✅ Used in memory for rate limiting at `/api/uplift`, never stored or logged by the app. (Your hosting provider's own access logs may still record them; cover this with `LEGAL_LOG_RETENTION`) |
| Retention | ✅ Impact-test rows are deleted after 13 months (`pruneUplift`). Everything is deleted on `shop/redact` |
| Processor terms (Art. 28) | ✅ `/legal/dpa` with Annex 1 security measures; subprocessor list at `/legal/subprocessors` |
| Merchant's own privacy notice | ✅ Settings → Legal and privacy has suggested text in 13 languages, with a copy button |
| No sale or sharing (CCPA) | ✅ Stated, and true of the code |

### Consumer protection (EU UCPD and Omnibus, UK DMCC Act 2024, US FTC Act)

| Risk | Mitigation |
|---|---|
| Fake urgency or countdowns | Countdowns end at the merchant's real date; no per-visitor resets exist in the code. The Boosters page and `/legal/promotions` explain the rule. The Terms make the merchant responsible |
| Misleading reference prices (EU 30-day rule) | Badges use Shopify's compare-at price; the guide explains the Omnibus rule |
| Codes that don't work | The admin says to create codes in Shopify Discounts first; the Terms require it |
| Lotteries and sweepstakes | Catch-a-deal gives the same code to everyone, with no purchase needed and no chance-based prize, so it is not a lottery. This is stated in the app, the Terms and the guide |
| Free-shipping threshold mismatch | The admin and the guide tell the merchant to match the real shipping rate |
| Unrealistic delivery deadlines | Per-country dates; the admin and the guide tell the merchant to use real carrier cut-offs |

### Accessibility (WCAG 2.2 AA, European Accessibility Act, ADA)

* Pause control on every animation, which is remembered.
* `prefers-reduced-motion` and a "never animate" setting.
* Moving content stops in under 5 s (2.2.2).
* No flashing (2.3.1).
* The advent calendar is a modal dialog with focus management.
* Status messages announce actions to screen readers.
* Decorations never cover controls and keep text contrast (covered by e2e tests).

Statement: `/legal/accessibility`.

### Licences

All of the roughly 570 third-party production dependencies are permissive (MIT, ISC, Apache-2.0, BSD, BlueOak, CC0 and similar). None are GPL or AGPL. `@shopify/polaris` uses Shopify's licence, which permits use in Shopify apps. All artwork is drawn in code, all sounds are synthesized, and textures are generated by `scripts/generate-textures.mjs`: no third-party assets.

## 2. Still needed from you (cannot be done in code)

1. **A lawyer review** of every document in `app/legal/`, in the country where you register. Especially review:
   * limitation of liability and indemnity (section 7–8 of the Terms);
   * governing law;
   * the DPA's SCC choices;
   * refunds and consumer-law carve-outs.
2. **Who provides the app.** You can launch as an individual: Shopify Partner accounts and the Billing API work for individuals, and the documents work with `LEGAL_COMPANY="Your Name, trading as Glintfox"`. Know the trade-offs:
   * **Personal liability.** As an individual (sole trader / sole proprietor) there is no separation between you and the business. If a merchant or shopper sues and wins more than the Terms' liability cap holds, your personal savings and assets are at risk. The cap and the indemnity in the Terms help, but courts do not always enforce them. A company (UK Ltd, Irish/EU GmbH or SARL equivalents, US LLC) separates that risk. It is cheap and quick in most countries, and you can switch later; the documents only need the new name.
   * **Your address is published.** Privacy law requires the provider's identity and contact details in the privacy policy, and EU/UK e-commerce rules require a postal address. Use a virtual office, mail-forwarding or registered-address service rather than your home address.
   * **Registration and tax.** In most countries you must register as self-employed and declare the income. Shopify pays partners without deducting your taxes. Check local VAT/sales-tax rules for digital services.
   * **Insurance** (item 7) matters more without a company.
3. **Fill the placeholders** through environment variables (`.env.example` lists them: `LEGAL_COMPANY`, `LEGAL_ADDRESS`, `SUPPORT_EMAIL` and so on). Use a dedicated support address (for example support@ your own domain, or a separate mailbox just for Glintfox), not your personal email. The pages show a "Draft" notice until every value is set.
4. **Hosting in the EU, or transfer safeguards.** `fly.toml` currently uses `primary_region = "iad"` (USA). Either move to an EU region (for example `fra` or `ams`), or make sure the provider is certified under the EU-US Data Privacy Framework or signs SCCs, and set `LEGAL_HOSTING_*` accordingly. Sign your hosting and database providers' DPAs.
5. **Registration or representatives where required:**
   * UK: the ICO data protection fee if you process UK data;
   * an Art. 27 GDPR representative if you have no EU establishment;
   * a UK Art. 27 representative if you have no UK establishment.
6. **Trademark check** for the name "Glintfox" in your main markets (EUIPO, UKIPO, USPTO) before launch.
7. **Insurance:** professional indemnity / errors and omissions, plus cyber liability cover.
8. **App Store listing:**
   * privacy policy URL `https://<your app URL>/legal/privacy`;
   * fill in the data-use questions consistently with `/legal/privacy`;
   * protected customer data: none.
9. **Scope re-approval:** existing installs must approve `write_pixels` and `read_customer_events` before the impact test can start. Until then the Boosters page shows a warning.
10. **An independent accessibility audit** with assistive-technology users. The statement says one is planned.
11. **Security basics in production:**
    * multi-factor authentication on Shopify Partner, GitHub, the hosting provider and the database;
    * secrets only in the host's secret store;
    * backups encrypted and rotated;
    * a written incident-response contact list (the DPA promises notice within 48 hours).

## 3. Where things live

| What | Where |
|---|---|
| Documents (Markdown) | `app/legal/*.md` |
| Public pages | `/legal`, `/legal/privacy`, `/legal/terms`, `/legal/dpa`, `/legal/subprocessors`, `/legal/storage`, `/legal/accessibility`, `/legal/promotions` |
| In-app links | Settings → Legal and privacy (all documents and the privacy-policy text), Plans (terms acceptance), Home footer, Boosters (fair promotions guide) |
| Placeholder filling | `app/lib/legal.server.ts` |
| Tests | `app/lib/__tests__/legal.test.ts` (placeholders, links, storage disclosure), `app/lib/__tests__/uplift.test.ts` (endpoint validation), `tests/e2e/boosters.spec.ts` (consent gating, booster behaviour) |

## 4. Operating from Indonesia

Checked on 5 December 2026 from public sources; rules here are changing fast, so confirm each point with an Indonesian lawyer or tax consultant (konsultan pajak).

| Topic | What applies | What to do |
|---|---|---|
| Business registration | Even as an individual (usaha perseorangan) you get a business ID (NIB) through OSS (oss.go.id). It is free. | Register on OSS with a KBLI code for software or digital platforms (for example 62019 or 58200; OSS helps choose). |
| Limited liability option | **PT Perorangan**: a one-person company for micro and small businesses. Founder must be an Indonesian citizen, 17+. No notary deed; filed online through AHU with a state fee of about Rp50,000 (2025 figure). | Recommended once the app earns money: it separates your personal assets. Keep business and personal money in separate accounts, or the protection can be lost. |
| Income tax | Individuals: turnover up to Rp500 million a year is tax-free; above that, final income tax of 0.5% of turnover (PP 55/2022), while turnover stays under Rp4.8 billion. A PT Perorangan pays 0.5% from the first rupiah, for a limited number of years. The government is revising these rules (PP 20/2026). | Use your NIK as tax ID, keep monthly turnover records, file the annual SPT. Fill in Shopify's tax form (W-8BEN for non-US partners) in the Partner Dashboard. |
| VAT (PPN) | Only required above Rp4.8 billion turnover a year. | Nothing for now. |
| Electronic system registration (PSE Lingkup Privat, Permenkominfo 5/2020) | Online services provided or operated in Indonesia must register with Komdigi; registration is done through OSS. | Register when you get your NIB. It is free. |
| Data protection (UU PDP 27/2022) | Applies to you as an Indonesian operator. Breach notice within 3 × 24 hours. Cross-border transfers (servers abroad) need equivalent protection or safeguards. Implementing rules (PP 33/2026) take effect 16 January 2027; the data protection agency is not running yet. | Covered in the privacy policy. Sign your hosting provider's data processing agreement. Hosting abroad is allowed for private operators. |
| EU and UK customers | GDPR and UK GDPR still apply when EU/UK merchants use the app, wherever you live. | Ask a lawyer whether you need an EU (Art. 27) representative or whether the "occasional processing" exemption covers you; representative services exist from about €100–300 a year. |
| Governing law in the Terms | Indonesian law with courts in your city is simplest for you to defend. International arbitration (for example SIAC Singapore) is more neutral but costs more. | Set `LEGAL_GOVERNING_LAW="the Republic of Indonesia"` and `LEGAL_COURTS` to your district court, for example `the South Jakarta District Court`. |
| Language of contracts (Law 24/2009) | Contracts with Indonesian parties must be in Bahasa Indonesia. | If you have Indonesian merchants, add an Indonesian translation of the Terms; the English version alone may not hold up against them. |
| Address | Your privacy policy must show an address; a PT also needs a registered domicile. | A virtual office (common in Jakarta and other cities) keeps your home address private. Check it is in a zone where business registration is allowed. |

