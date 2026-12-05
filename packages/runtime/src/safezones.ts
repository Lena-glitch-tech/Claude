/**
 * Collision safe zones: interactive and critical UI that decor must never
 * cover or visually crowd — navigation, cart icon, search, add-to-cart,
 * dynamic checkout buttons and checkout links.
 */

export const SAFE_SELECTORS = [
  "header nav a",
  "header a[href]",
  "header button",
  "header input",
  ".header__icons a",
  ".header__icon",
  "#cart-icon-bubble",
  "a[href$='/cart']",
  "a[href*='/cart?']",
  "a[href*='/account']",
  "a[href*='/search']",
  "a[href*='/checkout']",
  "[name='add']",
  "[name='checkout']",
  ".product-form__submit",
  ".shopify-payment-button",
  ".site-header__icons",
  ".site-nav",
  ".localization-form",
  "[data-glintfox-safe]",
].join(",");

/** Theme state that exists only while a drawer or modal is open; decor hides while any is rendered. */
export const OVERLAY_SELECTORS = [
  "cart-drawer.active",
  "cart-drawer.is-open",
  "cart-notification.active",
  ".cart-notification.active",
  ".drawer.active",
  ".drawer.is-active",
  ".drawer--is-open",
  ".js-drawer-open",
  "details[open] > .menu-drawer",
  "menu-drawer details[open]",
  "header-drawer details[open]",
  "dialog[open]",
  ".modal.is-open",
  ".modal--is-active",
  "body.overflow-hidden",
  "html.js-drawer-open",
].join(",");

/**
 * Dialog markup. Many themes (Dawn and Shopify's test-data theme among them) keep
 * their closed cart drawer and search box in the page with aria-modal="true", so
 * these count only while actually on screen: sizeable, in the viewport, not
 * hidden or fully transparent.
 */
export const MODAL_SELECTORS = "[aria-modal=true]";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const PAD = 6;

/** Visible safe-zone boxes in viewport coordinates (padded). */
export function collectSafeBoxes(root: ParentNode = document, extra = "", limit = 80): Box[] {
  const out: Box[] = [];
  const vh = innerHeight;
  const nodes = root.querySelectorAll<HTMLElement>(extra ? `${SAFE_SELECTORS},${extra}` : SAFE_SELECTORS);
  for (let i = 0; i < nodes.length && out.length < limit; i++) {
    const n = nodes[i];
    if (n.closest(".gf-root")) continue;
    const r = n.getBoundingClientRect();
    if (r.width < 2 || r.height < 2 || r.bottom < -vh || r.top > vh * 2) continue;
    out.push({ x: r.left - PAD, y: r.top - PAD, w: r.width + PAD * 2, h: r.height + PAD * 2 });
  }
  return out;
}

export const intersects = (a: Box, b: Box): boolean => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** Horizontal ranges of boxes overlapping the band [top, bottom). */
export function blockedRanges(boxes: Box[], top: number, bottom: number, offsetX = 0): [number, number][] {
  return boxes.filter((b) => b.y < bottom && b.y + b.h > top).map((b) => [b.x - offsetX, b.x + b.w - offsetX] as [number, number]);
}

export function isOverlayOpen(doc: Document = document): boolean {
  const list = doc.querySelectorAll<HTMLElement>(OVERLAY_SELECTORS);
  for (let i = 0; i < list.length; i++) {
    const el = list[i];
    if (el.closest(".gf-root")) continue;
    if (el === doc.body || el === doc.documentElement || el.getClientRects().length) return true;
  }
  return [...doc.querySelectorAll<HTMLElement>(MODAL_SELECTORS)].some((el) => !el.closest(".gf-root") && isShown(el));
}

/**
 * On screen for real: a closed drawer parked off-canvas or a collapsed search box is
 * not. checkVisibility also catches faded-out or hidden ones (ancestors included);
 * browsers without it still get the size and position checks.
 */
function isShown(el: HTMLElement): boolean {
  const r = el.getBoundingClientRect();
  return r.width > 39 && r.height > 39 && r.right > 0 && r.bottom > 0 && r.left < innerWidth && r.top < innerHeight && (!el.checkVisibility || el.checkVisibility({ opacityProperty: true, visibilityProperty: true }));
}
