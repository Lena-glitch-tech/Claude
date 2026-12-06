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

## App card subtitle (62 characters max)

Holiday & sale decor that sells: 406 looks, no theme code

## App introduction (100 characters max)

Seasonal decorations, free-shipping lights and countdowns that turn on by themselves, all year.

## App details (500 characters max)

Dress your store for 29 occasions, from Christmas and Halloween to Diwali and Black Friday, in 14 styles: 406 ready-made looks and over 34,000 combinations of 12 falling effects and 7 garland types, plus your own images. Schedule the year once and each look turns on by itself. Boosters help sell: free-shipping lights with a second goal, a shipping cut-off timer, an advent calendar with products, daily flash-sale countdowns and numbers for each tool. Fast, accessible, no theme code.

## Feature list (80 characters max each)

* 406 ready-made looks: 29 occasions × 14 styles, plus your own images
* 34,000+ combinations of 12 falling effects and 7 garland types
* Year-round schedule: each occasion turns on and off by itself
* Free-shipping lights with a second goal for a free gift or extra discount
* "Order within 2h 13m to ship today" cut-off timer, with holidays
* Advent calendar with codes, products and your own pictures behind each door
* Daily and weekly flash-sale countdowns on the promo bar
* Impact test with orders and revenue per visit, plus numbers for each booster

## Search terms

holiday decorations, christmas decorations, snow effect, halloween theme, seasonal banner, free shipping bar, countdown timer, advent calendar
