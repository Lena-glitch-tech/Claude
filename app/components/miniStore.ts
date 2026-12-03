/**
 * A small neutral storefront used for pack previews in the gallery and as the
 * placement-editor fallback when the real store is password protected.
 */
export const DEMO_HANDLES = ["demo-scarf", "demo-mug", "demo-candle", "demo-socks"];

export function miniStoreHtml({ full = false }: { full?: boolean } = {}): string {
  const s = full ? 1 : 0.5;
  const px = (n: number) => `${Math.round(n * s)}px`;
  const cards = DEMO_HANDLES.map(
    (h, i) => `<a href="/products/${h}" style="display:block;text-decoration:none;color:inherit"><div style="aspect-ratio:1;border-radius:${px(6)};background:linear-gradient(135deg,hsl(${30 + i * 70},35%,88%),hsl(${60 + i * 70},30%,74%))"><img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACw=" style="width:100%;height:100%;display:block;opacity:0"></div><div style="font-size:${px(13)};margin-top:${px(6)}">Product ${i + 1}</div><div style="font-size:${px(12)};opacity:.6">$${(19 + i * 7).toFixed(2)}</div></a>`,
  ).join("");
  return `<div style="font-family:system-ui,-apple-system,sans-serif;color:#1a1a1a;background:#fff;min-height:100%">
  <div style="background:#1a1a1a;color:#fff;text-align:center;font-size:${px(12)};padding:${px(6)}">Free shipping over $50</div>
  <header data-fe-header style="display:flex;align-items:center;justify-content:space-between;padding:${px(16)} ${px(24)};border-bottom:1px solid #eee">
    <a href="/" style="font-weight:700;font-size:${px(18)};text-decoration:none;color:inherit">Your Store</a>
    <nav style="display:flex;gap:${px(18)};font-size:${px(14)}"><a href="/collections/all" style="color:inherit;text-decoration:none">Shop</a><a href="/pages/about" style="color:inherit;text-decoration:none">About</a></nav>
    <a href="/cart" aria-label="Cart" style="font-size:${px(16)};text-decoration:none;color:inherit">Cart (2)</a>
  </header>
  <section data-fe-hero style="height:${px(300)};margin:0;background:linear-gradient(120deg,#d9e4ec,#b7c9d8);display:grid;place-items:center;text-align:center">
    <div><div style="font-size:${px(30)};font-weight:700">The seasonal edit</div><a href="/collections/all" style="display:inline-block;margin-top:${px(10)};background:#1a1a1a;color:#fff;padding:${px(10)} ${px(22)};font-size:${px(13)};text-decoration:none">Shop now</a></div>
  </section>
  <main style="display:grid;grid-template-columns:repeat(4,1fr);gap:${px(14)};padding:${px(24)}">${cards}</main>
</div>`;
}
