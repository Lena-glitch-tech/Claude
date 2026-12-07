# Glintfox

Seasonal, holiday and sale decorations for Shopify storefronts, with no theme code.

Merchants pick a collection and one of 14 styles. They place the decorations on
a live preview of their store and schedule the whole year: each collection
turns on by itself on its dates.

**406 ready-made looks** (29 occasions × 14 styles) and **34,104 combinations**
with the 12 falling effects (snow, confetti, leaves, petals, hearts, sparkles,
shamrocks, stars, pumpkins, bats, eggs, fireworks) and 7 garland types, before
corners, frames, ribbons and the merchant's own images. The numbers come from
`effectCounts()` and a test keeps this copy, the landing page and
[docs/LISTING.md](docs/LISTING.md) in step with the code.

* **Collections:** Winter Holidays (Christmas, Hanukkah, New Year), Valentine's
  Day, St. Patrick's Day, Spring & Easter, Mother's Day, Father's Day,
  Graduation, Red, White & Blue (US), Summer, Back to School, Halloween &
  Autumn, Sale (Black Friday, Cyber Monday, Boxing Day, January sales…) and
  more celebrations (Lunar New Year, Ramadan & Eid, Diwali). That is 29
  occasions in all. Mother's and Father's Day follow the store's country, for
  example March in the UK or March 19 in Spain and Italy, and Growth stores can
  add one entry per market.
* **Styles:** Funny / Cartoon (googly faces and puns), Doodle, Classic, Minimal,
  Cute / Kawaii, Watercolor, Retro, Pixel Art, Flat, Luxe (gold foil, dark
  themes), Paper Cut, Neon / Glow, 3D / Clay and Folk / Scandinavian. Glintfox delivers everything
through a **Theme App Extension**, so turning the app embed off, or
uninstalling, removes every decoration at once.

* **Storefront**: one `<canvas>` of particles plus SVG header decor, corners,
  page frame, hero frame, sale ribbon or bar with a countdown (one-off, daily or
  weekly) and copyable discount code (in a lazy promo chunk), product badges, an optional cursor trail and opt-in synthesized
  chimes. The core runtime is **under 16 KB gzipped** and loads on idle. It adds
  zero layout shift and never sits over the cart, nav or add-to-cart.
* **Boosters** (Growth plan), in a lazy 8 KB chunk:
  * free-shipping lights that fill up as the cart nears the threshold, then
    towards an optional second goal (a free gift or discount the merchant set up)
  * shipping cut-off: "Order within 2h 13m to ship today", with shipping days
    and holidays; after the cut-off it names the next shipping day
  * catch-a-deal: a gift drifts down once per visit and reveals the same code to everyone
  * advent calendar: one door a day with a message, code, link, the merchant's
    own picture or a product (title and picture resolved at publish)
  * delivery deadlines per country ("Order by 18 December…")
  * southern seasons: summer packs and snow-free Christmas south of the equator (all plans)
  * booster numbers: per tool, how many visits saw it and what share used it
    (promo bar views and code copies, door opens, gifts caught, goals reached);
    consent-gated, daily totals only
  * decoration impact test (Growth): consent-gated A/B test with a web pixel that
    stores only daily totals: add-to-cart rate, orders per visit and revenue per
    visit, with significance checks in the admin
* **Legal and privacy**: privacy policy, terms, DPA, subprocessors, storage
  disclosure, accessibility statement and a fair-promotions guide, served at
  `/legal/*` and linked in the app. See [docs/COMPLIANCE.md](docs/COMPLIANCE.md)
  for the audit and what you still have to do (lawyer review, company details).
* **Admin** (embedded, Polaris):
  * onboarding in three steps
  * gallery
  * pack editor with drag-and-drop placement on a live storefront snapshot
  * per-page and per-device targeting
  * brand palette suggestions from the theme
  * image uploads
  * calendar and list scheduling with timezones, "queue my year" and geo-targeting
  * settings and plans
* **13 languages**: English, German, French, Spanish, Italian, Dutch,
  Portuguese (European wording), Polish, Swedish, Danish, Norwegian Bokmål,
  Finnish and Czech.
  * Shoppers see controls, countdowns and promo text in the store language
    they are browsing in. Glintfox's default ribbon and badge texts are translated
    automatically; merchants can write their own per language in the pack editor.
  * The admin follows the merchant's Shopify admin language, with an override
    in **Settings → Language**.
  * Theme editor labels for the app embed and blocks are translated too.
* **Plans** (Shopify Billing API):

  | Plan | Price | What you get |
  |---|---|---|
  | Free | $0 | 1 pack, Flat, Doodle and Minimal styles, particles, header and corners |
  | Holiday Pass | $14.99 one-time | 120 days of every style and element, scheduling and uploads; passes stack |
  | Decor | $5.99/month or $49/year | The same all year; 7-day trial |
  | Growth | $19.99/month or $199/year | Decor plus boosters, the impact test and per-country decorations; 7-day trial |

  Earlier Season Pass and Pro charges keep working at their old price (Pro gets Growth).

* **Landing page** at `/` (visitors without `?shop=`; merchants still go straight to the admin): one scroll
  is one year. A string of lights is hung down the page as you scroll, the mascot carries its end,
  and the sky and falling particles blend from season to season while each stop scrubs a small demo.
  On top of that: a light-bulb intro, bunting that unfolds, a ticker that speeds up with your
  scroll, a draggable strip of the 14 styles, a box of decorations to drag onto a store, and a
  pinned snow globe that lands and dresses the store. Plain HTML/CSS/JS in `public/site/` plus a
  vendored copy of GSAP (free for commercial use, see `public/site/vendor/README.md`); self-hosted
  font, no cookies, respects "reduce motion". Set `APP_STORE_URL` once the listing is live.
* **Brand kit** in `brand/`: logo, stacked logo, icon and wordmark in colour, on-dark, navy, white
  and black (SVG, PNG, PDF), App Store icons, favicons, social preview images and the mascot. See
  [brand/BRAND.md](brand/BRAND.md) for colours, typography and which file to use where.
  In the admin the mascot sits in the setup guide, empty states and error screen, and the logo
  heads the login and legal pages (`app/components/Brand.tsx`, files in `public/img/`).

See [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) for how it fits together.

```
app/                      Remix admin (routes, Polaris components, server libs)
packages/core/            @glintfox/core: config parsing, scheduling/timezones, plans, billing state, targeting
packages/runtime/         storefront runtime + 14 style kits + per-occasion art chunks + admin preview bridge (built with esbuild)
extensions/glintfox-theme/ theme app extension: app embed + hero/countdown/badge app blocks + built assets
extensions/glintfox-pixel/ web pixel for the optional impact test (analytics consent only)
app/legal/                legal documents (Markdown, served at /legal/*)
public/site/              landing page served at / (HTML, CSS, JS, font, images)
brand/                    brand kit: logos, icons, favicons, social images, mascot
prisma/                   Session, Shop (draft config), BillingEvent, Upload, UpliftDaily
scripts/                  fixture server, Lighthouse before/after, texture generator
tests/                    Playwright e2e + theme fixtures
reports/                  latest Lighthouse results
```

## Setup

Requirements:

* Node 20 or newer.
* A [Shopify Partner](https://partners.shopify.com) account and a development store.
* [Shopify CLI](https://shopify.dev/docs/api/shopify-cli) 3.x (`npm i -g @shopify/cli`).

```sh
npm install
cp .env.example .env          # DATABASE_URL for local SQLite
npm run setup                 # prisma generate + migrate
npm run config:link           # create/link the app in your Partner org (writes client_id into shopify.app.toml)
npm run dev                   # = shopify app dev
```

`shopify app dev` builds the theme extension, starts a tunnel and the Remix
server, and prints an install link for your dev store. Then:

1. Open the app in your store admin and pick a pack in **Gallery**.
2. Follow the onboarding link to turn on the **Glintfox decorations** app
   embed. The theme editor opens with it pre-selected.
3. Press **Publish**. Use **View on store** to see it live.

The storefront runtime is prebuilt into `extensions/glintfox-theme/assets`. After
changing anything in `packages/runtime` or `packages/core`, run
`npm run build:runtime`; `npm run size` also enforces the size budgets.

Access scopes: `read_locales` was added so Glintfox can see which languages
your store publishes. After pulling this change, open the app on your dev store
and approve the updated permissions when Shopify asks.

Billing: charges are created as **test charges** on development stores (the app
reads `shop.plan.partnerDevelopment`, so Shopify's review stores are covered), and
everywhere when `NODE_ENV !== "production"` or `BILLING_TEST=true`.

## Testing

```sh
npm test               # vitest: config parsing, scheduling + DST/timezones, plans & billing state, targeting, runtime (jsdom), admin libs
npm run typecheck
npm run test:e2e       # Playwright against local theme fixtures, desktop + Pixel 7
PW_ALL_BROWSERS=1 npm run test:e2e   # + Firefox, WebKit, iPhone (run `npx playwright install firefox webkit` first)
npm run lighthouse     # before/after, mobile, median of 5 → reports/lighthouse.md
npm run compat         # real themes: Shopify's 14 free theme demo stores, desktop + mobile (needs network)
```

The e2e suite runs every fixture with the full Christmas pack and checks:

* no console errors;
* a **CLS of 0**, including while scrolling;
* decor layers ignore pointer events;
* the cart icon, nav links, add-to-cart and Buy now stay clickable
  (`elementFromPoint`) in every style;
* `prefers-reduced-motion` gives still decor with no animation loop;
* the pause button stops animation and remembers the choice;
* decor hides while the cart drawer is open;
* the countdown is exposed as `role="timer"` and the discount code can be copied;
* `?glintfox=off` turns everything off;
* **nothing is drawn over text**, so text keeps the contrast the theme gave it.

**About the fixtures.** `tests/fixtures/themes` holds hand-written
approximations of common Online Store 2.0 layouts:

* `dawn-*` uses Dawn's class names, with a sticky header, sticky add-to-cart and
  cart drawer.
* `classic` has a centred logo, an announcement bar and a full-bleed slideshow.
* `overlay` has a transparent header over the hero.
* `minimal` has a bare header.

They are **not** the real themes, and running Dawn itself in CI would need a
store. Before a release, do the manual pass below on real themes.

### Real-theme checklist

Run this on a dev store, with the full Christmas pack, on **Dawn, Refresh,
Sense and Craft** (all free), plus any paid theme you target:

- [ ] Header decor hangs under the header. It follows a sticky header on
      scroll and leaves gaps around the logo and icons.
- [ ] The cart icon, search, account and menu can all be clicked. The mobile
      menu drawer and cart drawer hide the decor.
- [ ] On a product page, Add to cart, Buy it now and the sticky add-to-cart bar
      are uncovered. The pause button sits above the sticky bar.
- [ ] The hero frame wraps the first slideshow or image banner.
- [ ] Badges sit on the right product cards: manual, tag, collection and
      on-sale rules.
- [ ] The theme editor works with the embed on: section reorder and
      re-render, and `request.design_mode`.
- [ ] Lighthouse on the live store:
      `npm run lighthouse -- --url https://STORE.myshopify.com/`.
      "Before" uses `?glintfox=off` and "after" is the live store. The drop must
      be **2 points or less**.
- [ ] Safari iOS and Firefox: the canvas renders, the pause control works and
      code copy works.

## Performance results

See [reports/lighthouse.md](reports/lighthouse.md). The report uses applied
(DevTools) throttling, mobile preset, median of 5:

* FCP, LCP and CLS do not change.
* TBT goes up by 0 to about 20 ms.
* The fixture pages score 100 before and after. They are much lighter than a
  real store, so the real-store run above is the one that counts. The script
  exits non-zero if the budget is exceeded.

Safeguards:

* inline idle loader;
* style and art chunks loaded on demand (only the active occasion's ornaments);
* device tiers and DPR caps;
* FPS-based particle shedding and auto-stop;
* pause when the tab is hidden or the canvas is off-screen;
* transform-only movement;
* elements mounted one per task.

## Deploying

The full launch checklist, including the steps only the owner can do, is in
[docs/LAUNCH.md](docs/LAUNCH.md).

1. **Database.** Development uses SQLite (`prisma/schema.prisma`). Production
   uses PostgreSQL through `prisma/postgres/schema.prisma`, which
   `npm run db:postgres-schema` generates from the SQLite schema, and its own
   migrations in `prisma/postgres/migrations`. A unit test fails while the two
   schemas differ. After changing a model, see the steps at the top of
   `scripts/postgres-schema.mjs`.
2. **Host (Fly.io example).** `Dockerfile` (Node 24, Debian) and `fly.toml` are included.
   ```sh
   fly launch --no-deploy
   fly postgres create && fly postgres attach <db-app>     # sets DATABASE_URL
   fly secrets set SHOPIFY_API_KEY=... SHOPIFY_API_SECRET=... SHOPIFY_APP_URL=https://<app>.fly.dev
   fly deploy
   ```
   The container applies pending PostgreSQL migrations on start
   (`npm run setup:production`), then serves the app.
3. **App config and extension.** Set `application_url` and the redirect URLs
   in the linked app config (`shopify.app.<name>.toml`) to your host, then run
   `npm run deploy`. This builds the runtime and runs `shopify app deploy`,
   which pushes the app config, webhooks, the theme extension and the pixel as
   a new app version.
4. `NODE_ENV=production` is set in the image. Charges are real, except on
   development stores (always test charges) or when `BILLING_TEST=true`.

### App Store and Built for Shopify notes

* No ScriptTag API and no theme file edits. Uninstalling leaves nothing behind:
  Shopify removes the embed, the blocks and the app-owned metafields.
  `shop/redact` deletes our data.
* The app is embedded, uses session-token auth and App Bridge navigation, and
  relies on Polaris throughout.
* All storefront animation can be stopped. `prefers-reduced-motion` is
  respected. Text is never covered. The countdown is announced politely, about
  once a minute.
* Mandatory compliance webhooks are handled in
  `app/routes/webhooks.compliance.tsx`. Glintfox stores no customer data.
* All charges go through the Billing API (`app/routes/app.billing.tsx`), with
  test charges in development.
* **Polaris React is in maintenance mode**: Shopify now recommends Polaris web
  components. The admin uses `@shopify/polaris` 13, which is still supported
  and accepted for Built for Shopify. Plan the migration before it is
  deprecated.

## Known limitations

* The dates for Ramadan/Eid, Diwali and Lunar New Year come from built-in
  tables for 2026–2030 (`TABLE_YEARS` in `packages/core/src/schedule/calendar.ts`).
  Extend the tables before 2031. Islamic and Hindu dates are approximate, and
  regional observance can differ by a day. Merchants see this note in **Schedule**.
* The placement editor fetches the public storefront HTML on the server and
  strips its scripts. It cannot preview password-protected stores, so it falls
  back to a built-in demo store, and script-rendered sections show as static
  markup.
* Badge rules (tag, collection, on sale) are resolved when you publish, up to
  250 products. Re-publish after big catalog changes. Billing webhooks also
  republish automatically.
* Automatic promo-text translations cover Glintfox's own default texts only.
  Text a merchant writes is shown as written unless they add their own
  translation in the pack editor's **Languages** card. Languages outside the
  13 supported ones fall back to English for controls, and units like "3 days"
  still come from the shopper's browser in their own language.
* The fixture-based e2e and Lighthouse runs are approximations. See the
  real-theme checklist above.
