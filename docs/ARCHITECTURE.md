# Festoon architecture

Festoon decorates a Shopify storefront for seasons, holidays and sale events.
Every storefront byte is delivered by a **Theme App Extension** (one app embed
plus optional app blocks), so turning the embed off or uninstalling the app
removes all decor instantly: there is no ScriptTag and no theme file edit.

## Data flow

```
Admin (Remix + Polaris)  ──publish──▶  AppInstallation app-data metafield  festoon.config  (JSON)
   │  draft config in Prisma                     │  read by Liquid, zero extra requests
   ▼                                             ▼
@festoon/core  ◀──── shared ────▶  Theme app extension: blocks/festoon-embed.liquid (target: body)
 parse · compile · schedule ·        ├─ inlines {cfg, ctx} as <script type="application/json">
 plans · targeting · theme           └─ <script defer> festoon.js  (core runtime, < 15 KB gz)
                                            └─ loads festoon-style-<style>.js on idle, on demand
```

* **Why app-data metafields** (`$app` namespace on the AppInstallation, read as
  `app.metafields.festoon.config`): app-owned, not editable by other apps or
  merchants, readable from theme app extensions without network calls, and
  deleted automatically on uninstall.
* **Scheduling is resolved in the browser.** Storefront HTML is cached by
  Shopify, so Liquid's `now` can be stale. The admin publishes the whole
  schedule (past one-off entries pruned) and `resolveActivePack()` runs on the
  shopper's clock with the merchant's timezone (or the shopper's own clock for
  "local" entries such as New Year at midnight).
* **Geo-targeting** uses `localization.country.iso_code` from Liquid.
* **Plan expiry is enforced on both sides.** A Season Pass is a one-time
  charge that Shopify never expires, so the app tracks its 60 days. The
  snapshot carries `planExpiresAt`; after it, the runtime applies
  `enforcePlan(cfg, "free")` itself, so expiry needs no cron job.

## Packages

| Path | What | Runs in |
| --- | --- | --- |
| `packages/core` | Config types, tolerant parser, compile, timezone + schedule resolution, occasion calendar, plans/billing state, theme settings helpers. No dependencies. | admin + storefront + tests |
| `packages/runtime` | Storefront engine: loader, single-canvas particles, DOM elements, safe zones, styles/art. Built by esbuild into the extension's `assets/`. Also imported by the admin for live previews. | storefront + admin preview |
| `app/` | Remix admin (Polaris, App Bridge), Prisma, billing, webhooks. | server + admin iframe |
| `extensions/festoon-theme` | App embed and app blocks (Liquid + built assets). | Shopify |

## Packs = occasion × style

18 occasions × 5 styles = 90 packs, built from parts rather than 90
hand-made asset sets:

* An **occasion** (`core/occasions.ts`) supplies a palette, motifs, the default
  particle shape and header decor, and badge/ribbon copy.
* A **style** (`runtime/src/styles/*`) is a renderer that turns motif
  primitives (paths, circles…) into SVG/canvas with its own treatment:
  * **Classy:** thin metallic strokes.
  * **Doodle:** wobbly sketch strokes and an offset fill.
  * **Flat:** solid fills.
  * **Retro:** vintage palette, offset print and grain.
  * **Realistic:** gradients, shading and generated WebP textures.
* Recoloring swaps palette entries, so every pack follows the merchant's brand
  colors.

All art is original and generated from code in this repository.

## Performance design

* The embed ships a ~300-byte inline loader that injects `festoon.js` after the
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
* Budget: the core bundle must stay under 15 KB gzipped (`npm run size` fails
  the build otherwise).

## Never break the layout

* Viewport decor sits in one `position:fixed; pointer-events:none` layer. Page
  decor (header, hero, badges) sits in one absolutely positioned layer in
  document coordinates. Festoon never changes the theme's own elements'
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

## Billing (Shopify Billing API only)

| Plan | Charge | Includes |
| --- | --- | --- |
| Free | n/a | 1 live pack; Flat and Doodle styles; particles, header and corners; "Powered by Festoon" |
| Season Pass | `appPurchaseOneTimeCreate`, $9.99, 60 days (stacks) | All styles and elements, scheduling, uploads, hide credit |
| Pro | `appSubscriptionCreate`, $4.99/mo or $39/yr, 7-day trial | Everything, including geo-targeting |

The pure logic (`core/plans`) decides entitlements and is unit-tested. The
server code (`app/lib/billing.server.ts`) only fetches billing state and
creates charges.
