# Glintfox brand kit

Everything here is generated from one vector source (traced from the approved logo artwork), so every file matches exactly.

## Which file do I use?

| Need | File |
|---|---|
| Website header, docs, invoices (light background) | `logo/svg/glintfox-logo-color.svg` |
| Same, on a dark background | `logo/svg/glintfox-logo-color-on-dark.svg` |
| One colour only (stamps, embroidery, single-colour print) | `logo/svg/glintfox-logo-navy.svg`, `-black.svg`, or `-white.svg` (reversed) |
| Square spaces (profile pictures, narrow columns) | `stacked/` or `icon/` |
| Shopify App Store / Partner Dashboard app icon | `app-icon/glintfox-app-icon-navy-1200.png` (1200 × 1200, no transparency; Shopify rounds the corners) |
| Website favicon | `favicon/` (see below) |
| Link previews (Open Graph, X/Twitter, Slack, WhatsApp) | `social/glintfox-og-light-1200x630.png` or `-dark-` |
| Printing (vector PDF) | `logo/pdf/` |
| Mascot (website, App Store screenshots, social posts) | `mascot/glintfox-mascot-lights.png` (transparent) or `.webp` |

**SVG** scales to any size and is the best choice wherever it is accepted (web, Figma, Canva Pro, Illustrator, Inkscape). **PNG** files have a transparent background, except app icons and favicons for home screens, which must be opaque. PNG sizes are widths in pixels.

### Favicon snippet

Copy the `favicon/` files to the root of your website and add:

```html
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="manifest" href="/site.webmanifest">
<meta name="theme-color" content="#031237">
```

The favicon drops the sparkle: at 16 px it only adds noise.

## Colours

| Name | HEX | RGB | Use |
|---|---|---|---|
| Fox Orange | `#F7800D` | 247 128 13 | The fox, accents, highlights |
| Midnight Navy | `#031237` | 3 18 55 | Wordmark, text, dark backgrounds |
| Cream | `#FCEBCA` | 252 235 202 | Fox cheeks, warm light backgrounds |
| Glint Gold | `#F6A729` | 246 167 41 | Sparkles only, sparingly |
| White | `#FFFFFF` | 255 255 255 | Backgrounds, text on navy |

Text contrast: navy on white 18.3:1, navy on cream 15.6:1, white on navy 18.3:1, orange on navy 7:1, gold on navy 9.1:1 (all pass WCAG AAA). **Don't** put orange or gold text on white or cream for body copy: contrast is too low (orange on white 2.6:1, gold on white 2:1). Use them for shapes, or for text on navy.

## Typography

The wordmark is artwork, not a font: always use the logo files. For headings and text next to it, use **Nunito** (free, SIL Open Font License; rounded like the wordmark). Weights: 800–900 for headings, 400–600 for text. The website self-hosts it from `public/site/fonts/`, so no request goes to Google.

## Rules

* **Clear space:** keep empty space around the logo at least the height of the fox's eye-to-chin (about a quarter of the logo height). The PNG and SVG files already include a small margin.
* **Minimum size:** full logo 120 px wide on screens (25 mm in print). Below that, use the icon.
* **Dark backgrounds:** use the `color-on-dark` version. It keeps a thin orange rim around the nose so the nose doesn't disappear into navy.
* Don't stretch, rotate, recolour, add shadows or outlines, rearrange the fox and the wordmark, or put the full-colour logo on busy photos (use the white version on a dark overlay instead).
* The sparkle over the "i" is part of the wordmark: never remove it or replace it with a dot.

## Mascot

The string-lights fox is the brand character: use it for the website, App Store screenshots, onboarding and social posts. It is a raster illustration (PNG/WebP), so for very large prints ask an illustrator to redraw it as vector. The logo fox (head only) is the mark; the mascot doesn't replace it in the logo.

Seasonal versions (hearts, pumpkins, costumes and so on) and poses for the app's screens: see [mascot/VARIATIONS.md](mascot/VARIATIONS.md) for the prompts and which occasion uses which.

## Regenerating

The files were exported from SVG with a headless browser (PNGs), Pillow (`favicon.ico`) and Chromium's PDF printer. To change a colour, edit the SVGs (all colours are plain `fill` values) and re-export.
