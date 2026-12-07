# Shopify App Store listing (draft)

Copy for the Glintfox listing. The field limits are Shopify's. The numbers come
from `effectCounts()` in `packages/core/src/catalog.ts`, and
`app/lib/__tests__/listing.test.ts` fails if they drift from the code.

## How the numbers are counted

| | Count | From |
|---|---|---|
| Occasions | 29 | `OCCASIONS` |
| Styles | 14 | `STYLES` |
| Ready-made looks | **406** | 29 occasions × 14 styles |
| Falling effects | 12 | `PARTICLE_SHAPES` without "custom" (snow, confetti, leaves, petals, hearts, sparkles, shamrocks, stars, pumpkins, bats, eggs, fireworks) |
| Garland types | 7 | `HEADER_KINDS` (garland, string lights, bunting, icicles, stockings, vine, fans) |
| Combinations | **34,104** | 406 looks × 12 falling effects × 7 garland types |

Corners, page frames, hero frames, ribbons, badges and the merchant's own
uploaded images come on top and are not counted. Competitors say "50+" or
"200+ effects". "406 ready-made looks" and "34,000+ combinations" are true and
can be checked against the code.

Shopify's checker refuses the word "free" outside the pricing section, even for
free shipping, so the copy below avoids it.

## App card subtitle (62 characters max)

Holiday & sale decor that sells: 406 looks, no theme code

## App introduction (100 characters max)

Seasonal decorations, shipping-goal lights and countdowns that turn on by themselves, all year.

## App details (500 characters max)

Dress your store for 29 occasions, from Christmas and Halloween to Diwali and Black Friday, in 14 styles: 406 ready-made looks and over 34,000 combinations of 12 falling effects and 7 garland types, plus your own images. Schedule the year once and each look turns on by itself. Boosters help sell: shipping-threshold lights with a second goal, a shipping cut-off timer, an advent calendar with products, daily flash-sale countdowns and numbers for each tool. Fast, accessible, no theme code.

## Feature list (80 characters max each)

* 406 ready-made looks: 29 occasions × 14 styles, plus your own images
* 34,000+ combinations of 12 falling effects and 7 garland types
* Year-round schedule: each occasion turns on and off by itself
* Shipping-threshold lights with a second goal: a gift or an extra discount
* "Order within 2h 13m to ship today" cut-off timer, with holidays
* Advent calendar with codes, products and your own pictures behind each door
* Daily and weekly flash-sale countdowns on the promo bar
* Impact test with orders and revenue per visit, plus numbers for each booster

## Search terms

holiday decorations, christmas decorations, snow effect, halloween theme, seasonal banner, shipping bar, countdown timer, advent calendar

## Pricing (Partner Dashboard → Pricing)

Must match `PRICES` in `packages/core/src/plans/plans.ts`. Prices in USD; both
subscriptions have a 7-day free trial; the yearly price is shown as an option.

| Plan | Price | Listed features |
|---|---|---|
| Free | Free | 1 decoration pack · Flat, Doodle and Minimal styles · Falling effects, garland and corners |
| Holiday Pass | $14.99 one-time (120 days) | All 14 styles and every element · Scheduling · Your own images |
| Decor | $5.99/month or $49/year | Every look, all year · Scheduling · Your own images · Up to 25 live packs |
| Growth | $19.99/month or $199/year | Everything in Decor · Free-shipping lights, cut-off timer, advent calendar, flash-sale countdowns · Impact test · Different decorations per country |

If the pricing form takes only recurring plans, list Free, Decor and Growth, and
mention the Holiday Pass under "Additional charges": "Holiday Pass: $14.99 once
for 120 days of all decorations, no subscription."
