# Launch checklist

Last full check: 6 December 2026, branch `claude/festoon-shopify-app-plan-2rb3ll`.

## 1. What is done and verified

| Area | Result |
|---|---|
| Unit tests | 186 pass (`npm test`) |
| Storefront end-to-end tests | 68 pass, desktop and mobile (`npm run test:e2e`) |
| Real-theme check | 54 of 54 checks pass on Shopify's free themes (`npm run compat`) |
| Storefront bundle budgets | all 47 within budget (`npm run size`); core 14.7 KB gzip of 16 |
| Storefront speed | Lighthouse mobile, before/after: every scenario scores 100, 0 points lost, layout shift 0, including every booster at once (`reports/lighthouse.md`; Shopify allows at most 10 points lost) |
| Type check and production build | pass |
| Production image | `Dockerfile` built and booted on Node 24 against PostgreSQL 16: migrations applied, pages served, runs as a non-root user |
| Database | PostgreSQL schema and migrations (`prisma/postgres/`), tested with 60 concurrent counter writes; SQLite for development |
| Webhooks | compliance (`customers/data_request`, `customers/redact`, `shop/redact`), `app/uninstalled`, `app/scopes_update` and billing; forged signatures get 401 |
| Data deletion | `shop/redact` erases every table holding shop data; a test fails if a new table is missed |
| Security | public endpoints validate input and are rate-limited; overlong paths (414) and bodies over 2 MB (413) are refused before routing; no secrets in the repository |
| Listing assets | app icons 1200×1200 (`brand/app-icon/`), draft screenshots 1600×900 (`docs/listing/`), listing copy (`docs/LISTING.md`) |

## 2. Before you submit (only you can do these)

Do them in this order. Items marked ★ block App Store review.

### A. Business and legal

1. ★ Fill the legal values (`.env.example` lists them: `LEGAL_COMPANY`, `LEGAL_ADDRESS`,
   `SUPPORT_EMAIL`, `LEGAL_EFFECTIVE_DATE` and so on). Until every value is set, the
   legal pages show "Draft" and gaps, and reviewers will reject the listing.
2. ★ A support email address you check daily, on your own domain or a dedicated mailbox.
3. The rest of `docs/COMPLIANCE.md` section 2: lawyer review, trademark check,
   insurance, registration. Not checked by Shopify, but important.

### B. Hosting (Fly.io example; any Docker host works)

1. `fly launch --no-deploy`. Keep the region `fra` (Frankfurt) from `fly.toml`: the legal
   documents say the data is in the EU.
2. `fly postgres create --region fra`, then `fly postgres attach <db-app>` (sets `DATABASE_URL`).
   Turn on daily backups.
3. `fly secrets set SHOPIFY_API_KEY=… SHOPIFY_API_SECRET=… SHOPIFY_APP_URL=https://<app>.fly.dev`
   plus the legal values from A.1. Do **not** set `BILLING_TEST` in production.
4. `fly deploy`. The container applies database migrations, then starts.
5. Open `https://<app>.fly.dev/`, `/legal/privacy` and `/legal/terms`: no "Draft" notice.

### C. Shopify app (Partner Dashboard)

1. ★ Create a **separate production app** (keep your current one for development),
   then `shopify app config link` to make `shopify.app.<name>.toml` for it.
2. ★ In that file set `application_url = "https://<app>.fly.dev"` and both redirect
   URLs (`/auth/callback`, `/auth/shopify/callback`). Keep the webhooks and scopes
   as in `shopify.app.toml`.
3. ★ `npm run deploy` with that config. This pushes the app settings, webhooks, the
   theme extension and the impact-test pixel, then release the version.
4. ★ Install the production app on a development store and run the live checks (D).

### D. Live checks on a development store (production app)

Development stores get test charges automatically (the app checks the store's plan),
so there is nothing to switch on or off for this pass or for Shopify's reviewers.

- [ ] Install, open the app: the home page loads inside the admin, no login screen.
- [ ] Turn on the app embed from the in-app button; decorations appear on the storefront.
- [ ] Garland, both top corners and the ribbon show and follow the header while scrolling.
- [ ] Buy each plan with a test charge: Holiday Pass, Decor monthly and yearly,
      Growth monthly and yearly (also Decor → Growth and back); then downgrade to
      Free. Each switch works without reinstalling.
- [ ] Boosters: free-shipping lights with a second goal, the shipping cut-off showing
      the shop's own time, advent door with a product, a daily repeating countdown.
- [ ] Impact test: start it, place a test order, and check orders show in the results
      the next day.
- [ ] Booster numbers appear after a few visits from a browser that accepted cookies.
- [ ] Uninstall: the storefront has no Glintfox left. Reinstall: settings are still there.

### E. Listing (Partner Dashboard → Distribution → App listing)

1. ★ Copy from `docs/LISTING.md` (subtitle, introduction, details, features, search terms).
2. ★ App icon: `brand/app-icon/glintfox-app-icon-orange-1200.png`, or the navy or cream one.
3. ★ Screenshots, 1600×900, 3 to 6. The drafts in `docs/listing/` come from the test
   storefront with placeholder products. Shots from your own demo store with real
   products convert better; add at least one of the admin (Gallery or Boosters page).
   `scripts/listing-shots.mjs` lists each draft's alt text.
4. ★ Pricing must match the app: Free; Holiday Pass $14.99 once for 120 days;
   Decor $5.99 every 30 days or $49 a year; Growth $19.99 every 30 days or $199 a
   year. Both subscriptions have a 7-day free trial.
5. ★ Privacy policy URL: `https://<app>.fly.dev/legal/privacy`. Support email from A.2.
6. ★ Data and privacy answers, consistent with `/legal/privacy`:
   * Protected customer data: Shopify counts "total order value" as protected customer
     data, and the impact-test pixel reads it from completed checkouts. Check Partner
     Dashboard → API access → Protected customer data. If it asks, request **level 1
     only** (no name, email, phone or address fields), reason: "aggregate A/B
     measurement of revenue per visit; only daily totals are stored, no identifiers".
     The pixel never reads names, emails or addresses.
   * The app stores shop settings, daily aggregate counts and billing events; no
     shopper personal data.
7. ★ Demo screencast (required): about 2 minutes, English or subtitled. Suggested order:
   install → turn on the embed → pick an occasion and a style in the Gallery →
   publish → storefront → Schedule → Boosters (free-shipping lights, cut-off, advent) →
   Plans page.
8. ★ Testing instructions for reviewers, for example:
   > Install on any development store. On Home, "Turn it on" enables the app embed
   > in the live theme. In Gallery, choose a look and click "Use", then "Publish" on
   > Home: the decorations show on the online store at once. Paid features (all styles and Schedule with any
   > paid plan; Boosters and the impact test with Growth) unlock with a test charge on the Plans page. Nothing needs a login or
   > theme code.
9. Demo store URL (optional): a password-free store with a live pack is the best sales page.

## 3. After launch

* **Watch** the host's logs for `[glintfox]` warnings during the first days, and check
  that the database backups ran.
* **Monthly:** `npm audit --omit=dev`. Known and accepted: build-time tools (Remix dev,
  Vite, Prisma CLI) and four React Router 6 advisories fixed only in React Router 7.
  None affects the app as used: route matching is guarded by `server.mjs` (414 for long
  paths), user input never reaches a client-side redirect, and single-fetch (turbo-stream)
  is off. Plan the move to React Router 7 and Polaris web components within the year.
* **Before 2031:** extend the Ramadan, Eid, Diwali and Lunar New Year date tables
  (`packages/core/src/schedule/calendar.ts`).
* **Changing the database:** see the steps at the top of `scripts/postgres-schema.mjs`.
