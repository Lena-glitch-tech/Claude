# Cookies and browser storage

**Last updated:** {{EFFECTIVE_DATE}}

## On the merchant's storefront (shoppers)

Festoon **sets no cookies** on storefronts. It keeps a few small values in the shopper's own browser (`localStorage` and, for the web pixel, `sessionStorage`). Festoon's decorations and boosters never send these values to our servers.

| Key | Purpose | Set when | Kept | Consent |
|---|---|---|---|---|
| `festoon:paused` | Remembers that the shopper paused the animations | Shopper presses the pause button | Until the shopper resumes or clears site data | Not required: strictly necessary for a function the shopper asked for |
| `festoon:bar:<pack>` | Remembers that the shopper closed a promotion bar | Shopper closes the bar | Until site data is cleared | Not required (same reason) |
| `festoon:dl:<date>` | Remembers that the shopper closed a delivery-deadline message | Shopper closes the message | Until site data is cleared | Not required (same reason) |
| `festoon:caught:<code>` | Shows the code again after the shopper caught the gift | Shopper catches the gift | Until site data is cleared | Not required (same reason) |
| `festoon:advent:<start date>` | Remembers which advent doors the shopper opened | Shopper opens a door | Until site data is cleared | Not required (same reason) |
| `festoon_ab` | Impact test group ("with" or "without" decorations) and test number | Only if the store runs the impact test **and** the shopper allowed analytics | Until the test changes, consent is withdrawn (then deleted at once), or site data is cleared | **Analytics consent required**, checked through Shopify's Customer Privacy API |
| `festoon_px_v_<test>`, `festoon_px_a_<test>` (session storage, inside Shopify's pixel sandbox) | Makes sure each browsing session is counted at most once | Only with analytics consent, while a test runs | Until the browser tab session ends | **Analytics consent required**, enforced by Shopify |

Shoppers can delete all of these by clearing the site's data in their browser.

## In the Festoon admin (merchants)

| Cookie | Purpose | Kept |
|---|---|---|
| `festoon_lang` | Remembers the admin language you chose | 1 year |
| Shopify session cookies | Set by Shopify to keep you logged in to the admin | See Shopify's cookie policy |

`festoon_lang` is a preference you set yourself and is strictly necessary for that function.
