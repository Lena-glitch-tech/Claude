/**
 * The element that scrolls the page. Usually the document itself, but some themes lock
 * <html> and <body> and scroll a full-screen wrapper instead (Horizon: `html:has(.page-wrapper)`
 * is `overflow: hidden`, and `.page-wrapper` scrolls). Then `scrollY` stays 0, the window gets
 * no scroll events, and anything absolutely positioned in <body> stays put while the page moves.
 */
const cache = new WeakMap<Document, HTMLElement>();

const overflowY = (n: Element) => {
  const c = getComputedStyle(n);
  return c.overflowY || c.overflow;
};
const scrolls = (n: Element) => /auto|scroll|overlay/.test(overflowY(n));

export function pageScroller(doc: Document = document): HTMLElement {
  const hit = cache.get(doc);
  if (hit?.isConnected) return hit;
  const se = (doc.scrollingElement as HTMLElement | null) ?? doc.documentElement;
  let found = se;
  const locked = !scrolls(se) && !scrolls(doc.body) && /hidden|clip/.test(overflowY(se) + overflowY(doc.body));
  if (locked) {
    const vh = doc.defaultView?.innerHeight ?? 0;
    // A wrapper as tall as the screen, at most two levels into <body>, that scrolls.
    const near = [...Array.from(doc.body.children), ...Array.from(doc.body.children).flatMap((c) => Array.from(c.children))];
    const w = near.find((n): n is HTMLElement => n instanceof HTMLElement && !n.closest(".gf-root") && scrolls(n) && n.clientHeight >= vh * 0.9);
    if (w) found = w;
  }
  cache.set(doc, found);
  return found;
}

/** True when the page scrolls inside a wrapper rather than the document. */
export const scrollsInWrapper = (doc: Document = document): boolean => pageScroller(doc) !== ((doc.scrollingElement as HTMLElement | null) ?? doc.documentElement);

/** How far the page is scrolled, whichever element scrolls it. */
export function pageScrollY(doc: Document = document): number {
  return scrollsInWrapper(doc) ? pageScroller(doc).scrollTop : (doc.defaultView?.scrollY ?? 0);
}

/** Forget the cached scroller (theme editor re-renders). */
export function resetScroller(doc: Document = document): void {
  cache.delete(doc);
}

/**
 * Calls `fn` when the page scrolls. Element scroll events don't bubble, so listen in the
 * capture phase on the window: that sees the document's scrolls and a wrapper's alike.
 * Scrolls inside drawers and menus are ignored.
 */
export function onPageScroll(fn: () => void, doc: Document = document): () => void {
  const win = doc.defaultView ?? window;
  const h = (e: Event) => {
    const t = e.target;
    if (t === doc || t === doc.documentElement || t === doc.body || t === pageScroller(doc)) fn();
  };
  win.addEventListener("scroll", h, { passive: true, capture: true });
  return () => win.removeEventListener("scroll", h, { capture: true });
}
