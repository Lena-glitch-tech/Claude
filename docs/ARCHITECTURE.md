# Glintfox architecture

Glintfox decorates a Shopify storefront for seasons, holidays and sale events.
Every storefront byte is delivered by a **Theme App Extension** (one app embed
plus optional app blocks), so turning the embed off or uninstalling the app
removes all decor instantly: there is no ScriptTag and no theme file edit.

## Data flow

```
Admin (Remix + Polaris)  ──publish──▶  AppInstallation app-data metafield  glintfox.config  (JSON)
   │  draft config in Prisma                     │  read by Liquid, zero extra requests
   ▼                                             ▼
@glintfox/core  ◀──── shared ────▶  Theme app extension: blocks/glintfox-embed.liquid (target: body)
 parse · compile · schedule ·        ├─ inlines {cfg, ctx} as <script type="application/json">
 plans · targeting · theme           └─ <script defer> glintfox.js  (core runtime, < 16 KB gz)
                                            └─ loads glintfox-style-<style>.js on idle, on demand
```

* **Why app-data metafields** (`$app` namespace on the AppInstallation, read as
  `app.metafields.glintfox.config`): app-owned, not editable by other apps or
  merchants, readable from theme app extensions without network calls, and
  deleted automatically on uninstall.
* **Scheduling is resolved in the browser.** Storefront HTML is cached by
  Shopify, so Liquid's `now` can be stale. The admin publishes the whole
  schedule (past one-off entries pruned) and `resolveActivePack()` runs on the
  shopper's clock with the merchant's timezone (or the shopper's own clock for
  "local" entries such as New Year at midnight).
* **Geo-targeting** uses `localization.country.iso_code` from Liquid.
* **Plan expiry is enforced on both sides.** A Holiday Pass is a one-time
  charge that Shopify never expires, so the app tracks its 120 days. The
  snapshot carries `planExpiresAt`; after it, the runtime applies
  `enforcePlan(cfg, "free")` itself, so expiry needs no cron job.

## Packages

| Path | What | Runs in |
| --- | --- | --- |
| `packages/core` | Config types, tolerant parser, compile, timezone + schedule resolution, occasion calendar, plans/billing state, theme settings helpers. No dependencies. | admin + storefront + tests |
| `packages/runtime` | Storefront engine: loader, single-canvas particles, DOM elements, safe zones, styles/art. Built by esbuild into the extension's `assets/`. Also imported by the admin for live previews. | storefront + admin preview |
| `app/` | Remix admin (Polaris, App Bridge), Prisma, billing, webhooks. | server + admin iframe |
| `extensions/glintfox-theme` | App embed and app blocks (Liquid + built assets). | Shopify |

## Packs = occasion × style

29 occasions × 14 styles = 406 packs, built from parts rather than 406
hand-made asset sets. Occasions are grouped into 13 **collections**
(`core/collections.ts`) for the gallery and the yearly schedule; the calendar
(`core/schedule/calendar.ts`) gives each occasion one or more date windows,
including movable feasts (Easter, US federal holidays) and per-country
Mother's and Father's Days.

* An **occasion** (`core/occasions.ts`) supplies a palette, motifs, the default
  particle shape and header decor, and badge/ribbon copy.
* A **style** (`runtime/src/styles/*`) is a renderer that turns motif
  primitives (paths, circles…) into SVG/canvas with its own treatment:
  * **Cartoon:** thick ink outlines, drop shadow, googly faces and a pun.
  * **Doodle:** wobbly sketch strokes and an offset fill.
  * **Classic:** gradients, shading and generated WebP textures.
  * **Minimal:** single-weight line art.
  * **Kawaii:** pastel palette with small smiling faces.
  * **Watercolor:** soft washes with a paper-bleed filter.
  * **Retro:** vintage palette, halftone, offset print and grain.
  * **Pixel Art:** rasterised to a coarse grid.
  * **Flat:** solid fills.
  * **Luxe:** gold foil line work, best on dark themes.
  * **Paper Cut:** layered paper shadows and stitched edges.
  * **Neon:** glowing tubes, best on dark themes.
  * **Clay:** puffy lighting for a 3D look.
  * **Folk:** Scandinavian stitching and dotted pattern.
  Old packs saved as Classy or Realistic load as Luxe and Classic.
* **Art** is split by occasion: `glintfox.js` carries no ornaments, and the
  storefront fetches one style chunk plus `glintfox-art-<occasion>.js` in
  parallel. Motifs placed into headers and corners carry their scale (`k`),
  so each style keeps outlines in proportion.
* Recoloring swaps palette entries, so every pack follows the merchant's brand
  colors.

All art is original and generated from code in this repository.

## Performance design

* The embed ships a ~300-byte inline loader that injects `glintfox.js` after the
  `load` event, on idle. The parser never discovers the runtime, so it never
  competes with theme CSS, fonts or the LCP image.
* Elements mount one per task (`stagger`), so boot never creates one long task.
* Every element is positioned with `transform` and laid out at its final size
  before it becomes visible. Following a sticky header, lifting controls
  above a sticky add-to-cart bar, or shrinking a corner never counts as layout
  shift. The e2e suite asserts a CLS of 0.
* One `<canvas>` for every particle and cursor sparkle. There are no DOM nodes
  per particle, particle objects are pooled, and sprites are pre-rendered once
  per shape and color.
* **Device tier** comes from `hardwareConcurrency`, `deviceMemory`,
  `saveData`, screen size and the merchant's performance mode. **Measured FPS**
  then sheds particles (and finally stops them) on slow devices.
* Pauses when the tab is hidden (`visibilitychange`) or the canvas is
  off-screen (`IntersectionObserver`, used by admin previews).
* `prefers-reduced-motion` means static decor only: the particle engine is
  never started and twinkle animations are disabled.
* Budget: the core bundle must stay under 16 KB gzipped (`npm run size` fails
  the build otherwise).

## Never break the layout

* Viewport decor sits in one `position:fixed; pointer-events:none` layer. Page
  decor (header, hero, badges) sits in one absolutely positioned layer in
  document coordinates. Glintfox never changes the theme's own elements'
  styles or layout.
* **Safe zones:** navigation links, the cart icon, search, add-to-cart,
  dynamic checkout and checkout links. Header pieces that would overlap them
  are skipped, corners that overlap them hide, and in text-safe mode particles
  fade over them.
* When a drawer or modal is open (cart drawer, menu drawer,
  `[aria-modal=true]`, `<dialog open>`) the decor layers hide.
* The only interactive parts (pause control, ribbon copy button, sound button)
  opt back into pointer events and are keyboard and screen-reader accessible.

## Admin

* **Pages:** Dashboard (master toggle, onboarding checklist), Gallery,
  Editor, Schedule, Settings, Billing.
* **Editor preview:** shows a snapshot of the merchant's real storefront HTML
  with the runtime injected, using `srcDoc` so storefront `frame-ancestors`
  headers don't apply. Elements are dragged onto drop zones laid over it. If
  the storefront is password-protected, a built-in demo storefront is used
  instead, and "Open in theme editor" gives the true live view.

## Languages

Supported: `LANGS` in `packages/core/src/i18n/langs.ts` (English plus 12
European languages).

* **Storefront controls.** The embed passes `request.locale.iso_code` as
  `ctx.l` and the translated control strings (`glintfox.ui.*` in the theme
  extension's `locales/*.json`, via Liquid `| t`) as `ctx.i`. The runtime has
  English defaults only (`packages/runtime/src/i18n.ts`), so no translation
  tables ship in `glintfox.js`. Countdown units use `Intl.NumberFormat` with
  the shopper's language.
* **Promo text.** `RibbonEl.tr` and `BadgesEl.tr` map a language to text. On
  publish, `withDefaultTranslations` fills them for the store's published
  languages (`shopLocales`, needs `read_locales`) while the text is still a
  Glintfox default. Merchant entries always win. The runtime picks one with
  `localizePack` (full tag, then base language; `no`/`nn` read `nb`).
* **Admin.** `app/i18n/en.ts` is the source catalog; `app/i18n/messages/*`
  hold the other 12. A unit test checks every language has every key with the
  same placeholders. The language comes from Shop.adminLang (Settings), else
  Shopify's `locale` parameter (remembered in a cookie), else
  Accept-Language. Only the chosen catalog and Polaris's matching
  translations are sent to the browser. Occasion, style and collection names
  come from `packages/core/src/i18n/content/*`, shared with pack naming.
* **Plan warnings** are codes (`planIssues`), translated in the admin.

## Billing (Shopify Billing API only)

| Plan | Charge | Includes |
| --- | --- | --- |
| Free | n/a | 1 live pack; Flat, Doodle and Minimal styles; particles, header and corners |
| Holiday Pass | `appPurchaseOneTimeCreate`, $14.99, 120 days (stacks) | All styles and elements, scheduling, uploads; 10 live packs |
| Decor | `appSubscriptionCreate`, $5.99/mo or $49/yr, 7-day trial | The same all year; 25 live packs |
| Growth | `appSubscriptionCreate`, $19.99/mo or $199/yr, 7-day trial | Decor plus boosters, the impact test and geo-targeting; 50 live packs |

Charges from the first price list (`LEGACY_BILLING`: Season Pass, Pro Monthly,
Pro Annual) are no longer offered but still recognised: Shopify keeps billing
a subscription at its approved price, so those merchants keep their price. Pro
gives Growth; a Season Pass gives its 60 days as a Holiday Pass.

The pure logic (`core/plans`) decides entitlements and is unit-tested. The
server code (`app/lib/billing.server.ts`) only fetches billing state and
creates charges.
