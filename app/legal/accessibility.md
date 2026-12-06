# Accessibility statement

**Last updated:** {{EFFECTIVE_DATE}}

We want everyone to be able to shop on stores that use Glintfox. Glintfox's storefront features are designed to conform to **WCAG 2.2 level AA**. That includes WCAG 2.1 level AA, which the European Accessibility Act's standard (EN 301 549) and the US Department of Justice's ADA rule refer to, and which the UK uses as its benchmark.

## What we do

* **Pause, stop, hide (WCAG 2.2.2):**
  * every animation can be paused with a visible, keyboard-accessible button, and the choice is remembered;
  * the "catch-a-deal" gift moves for less than 5 seconds, then stays still;
  * bulbs blink at most three times.
* **Reduced motion:** Glintfox respects the operating system's "reduce motion" setting and shows still decorations instead. Merchants can also choose "never animate".
* **No flashing (2.3.1):** nothing flashes more than three times per second.
* **Content is never hidden:**
  * decorations do not take pointer events;
  * they keep clear of navigation, cart, add-to-cart and checkout buttons;
  * they hide while drawers and pop-ups are open;
  * a "text-safe" mode keeps decorations away from text so contrast is not reduced.
* **Keyboard and screen readers:**
  * all controls are real buttons with accessible names;
  * the advent calendar is a modal dialog with focus management and Escape to close;
  * copy-code buttons announce success through a status message;
  * decorative graphics are hidden from assistive technology.
* **Language:** shopper-facing texts follow the store language in 13 languages.
* **No layout shift:** decorations are overlays and do not move page content.

These behaviours are covered by automated browser tests on several theme layouts, desktop and mobile.

## Known limitations

* The colours, texts and images a merchant chooses can lower contrast. The editor warns about low contrast, but the final choice is the merchant's.
* Synthesized festive sound plays only when the shopper turns it on.
* We have not yet completed an audit by an independent accessibility specialist with assistive-technology users. It is planned.

## Feedback

If something in Glintfox makes a store hard to use for you, email {{EMAIL}}. We aim to reply within 5 business days. If you are a shopper, please also tell the store, which can turn features off at once.
