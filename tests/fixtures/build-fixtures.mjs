// Generates static storefront fixtures that mimic the markup patterns of
// popular Online Store 2.0 themes (Dawn-family custom elements, classic
// "site-header" themes, transparent headers over a slideshow, and a
// minimal theme). They are approximations for automated layout tests —
// real-theme verification is still a manual checklist (see README).
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, "themes");
mkdirSync(out, { recursive: true });

const products = Array.from({ length: 8 }, (_, i) => ({
  handle: ["wool-scarf", "ceramic-mug", "pine-candle", "knit-beanie", "gift-box", "star-ornament", "cozy-socks", "tea-sampler"][i],
  title: ["Wool Scarf", "Ceramic Mug", "Pine Candle", "Knit Beanie", "Gift Box", "Star Ornament", "Cozy Socks", "Tea Sampler"][i],
  price: [39, 18, 24, 29, 45, 12, 15, 22][i],
  hue: (i * 47) % 360,
}));

const enc = (s) => encodeURIComponent(s).replace(/'/g, "%27");
const img = (hue, w = 600, h = 600, label = "") =>
  `data:image/svg+xml,${enc(`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='hsl(${hue},45%,82%)'/><stop offset='1' stop-color='hsl(${(hue + 40) % 360},40%,62%)'/></linearGradient></defs><rect width='100%' height='100%' fill='url(#g)'/><text x='50%' y='52%' font-family='sans-serif' font-size='${Math.round(w / 14)}' text-anchor='middle' fill='rgba(0,0,0,.35)'>${label}</text></svg>`)}`;

const body = (inner, cls = "") => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Fixture store</title><link rel="stylesheet" href="/fixtures/base.css"></head><body class="${cls}">${inner}<!--GLINTFOX--></body></html>`;

const footer = `<footer class="footer"><div class="page-width"><p>© 2026 Fixture Goods</p><ul><li><a href="/pages/contact">Contact</a></li><li><a href="/policies/refund-policy">Refunds</a></li></ul></div></footer>`;

const cardsDawn = products
  .map(
    (p) => `<li class="grid__item"><div class="card-wrapper product-card-wrapper"><div class="card card--standard"><div class="card__inner"><div class="card__media"><div class="media media--square"><img src="${img(p.hue, 600, 600, p.title)}" alt="${p.title}" width="600" height="600" loading="lazy"></div></div></div><div class="card__content"><h3 class="card__heading"><a href="/products/${p.handle}" class="full-unstyled-link">${p.title}</a></h3><div class="price"><span class="price-item">$${p.price}.00</span></div></div></div></div></li>`,
  )
  .join("");

const dawnHeader = `<div class="announcement-bar" role="region"><p class="announcement-bar__message">Free shipping on orders over $50</p></div>
<sticky-header class="header-wrapper"><header class="header page-width"><h1 class="header__heading"><a href="/" class="header__heading-link">Fixture Goods</a></h1>
<nav class="header__inline-menu"><ul class="list-menu"><li><a class="header__menu-item" href="/collections/all">Shop</a></li><li><a class="header__menu-item" href="/collections/gifts">Gifts</a></li><li><a class="header__menu-item" href="/pages/about">About</a></li></ul></nav>
<div class="search-modal modal__content" role="dialog" aria-modal="true" aria-label="Search"><input type="search" class="search__input" aria-label="Search"><button type="submit" class="search__button" aria-label="Search">⌕</button></div>
<div class="header__icons"><a href="/search" class="header__icon header__icon--search" aria-label="Search">⌕</a><a href="/account/login" class="header__icon header__icon--account" aria-label="Account">◯</a><a href="/cart" class="header__icon header__icon--cart" id="cart-icon-bubble" aria-label="Cart">🛒<span class="cart-count-bubble">2</span></a></div></header></sticky-header>`;

const cartDrawer = `<cart-drawer class="drawer"><div class="drawer__inner" role="dialog" aria-modal="true" aria-label="Your cart"><h2>Your cart</h2><a href="/checkout" class="button" id="checkout">Check out</a><button type="button" class="drawer__close" onclick="this.closest('cart-drawer').classList.remove('active');document.body.classList.remove('overflow-hidden')">Close</button></div></cart-drawer>
<script>document.getElementById('cart-icon-bubble').addEventListener('click',function(e){e.preventDefault();document.querySelector('cart-drawer').classList.add('active');document.body.classList.add('overflow-hidden')});</script>`;
// Like Dawn and Shopify's test-data theme, the closed cart drawer and search box stay in the
// page with aria-modal="true": the drawer parked off-canvas, the search box (in the header,
// its field and button hanging below it) faded out (base.css).

const pages = {
  // Dawn-family (Dawn, Refresh, Sense, Craft share this markup).
  "dawn-index.html": body(`${dawnHeader}<main id="MainContent">
<section class="shopify-section"><div class="banner banner--large"><img class="banner__media" src="${img(200, 1600, 700, "Winter collection")}" alt="" width="1600" height="700"><div class="banner__content"><h2 class="banner__heading">The winter edit</h2><p class="banner__text">Warm layers, slow mornings.</p><a class="button" href="/collections/all">Shop now</a></div></div></section>
<section class="shopify-section page-width"><h2>Featured collection</h2><ul class="grid product-grid">${cardsDawn}</ul></section>
<section class="shopify-section page-width rich-text"><h2>Made slowly</h2><p>${"Small batches, natural materials and a lot of care. ".repeat(12)}</p></section>
</main>${footer}${cartDrawer}`),
  "dawn-product.html": body(`${dawnHeader}<main id="MainContent" class="page-width product">
<div class="product__media-wrapper"><img src="${img(20, 900, 900, "Wool Scarf")}" alt="Wool scarf" width="900" height="900"></div>
<div class="product__info-wrapper"><h1 class="product__title">Wool Scarf</h1><div class="price"><s>$49.00</s> <span class="price-item">$39.00</span></div>
<form class="product-form"><button type="submit" name="add" class="product-form__submit button">Add to cart</button><div class="shopify-payment-button"><button type="button" class="shopify-payment-button__button">Buy it now</button></div></form>
<p>${"Soft merino wool, knitted in Portugal. ".repeat(8)}</p></div>
<div class="sticky-atc"><span>Wool Scarf — $39.00</span><button type="button" name="add" class="button">Add to cart</button></div></main>${footer}${cartDrawer}`, "template-product"),
  // Classic section-based themes with .site-header markup.
  "classic-index.html": body(`<div class="announcement"><a href="/collections/sale">Holiday sale — up to 40% off</a></div>
<header class="site-header" id="shopify-section-header"><div class="page-width site-header__inner"><a class="site-header__logo" href="/">FIXTURE&nbsp;CO</a><nav class="site-nav"><a href="/collections/new">New</a><a href="/collections/women">Women</a><a href="/collections/men">Men</a><a href="/collections/sale">Sale</a></nav><div class="site-header__icons"><a href="/search">Search</a><a href="/account">Account</a><a href="/cart" class="js-drawer-open-cart">Cart (0)</a></div></div></header>
<main><div class="slideshow-wrapper"><div class="slideshow hero" style="height:520px;background:url('${img(330, 1600, 520, "Slideshow")}') center/cover"><div class="hero__text"><h2>Holiday gifting</h2><a class="btn" href="/collections/gifts">Explore</a></div></div></div>
<div class="page-width"><div class="grid grid--uniform">${products.map((p) => `<div class="grid__item grid-product"><a href="/products/${p.handle}" class="grid-product__link"><div class="grid-product__image-wrap"><img src="${img(p.hue, 500, 620, p.title)}" alt="" width="500" height="620"></div><div class="grid-product__title">${p.title}</div><div class="grid-product__price">$${p.price}</div></a></div>`).join("")}</div></div></main>${footer}`, "classic"),
  // Transparent header overlaying a full-bleed hero (common in premium themes).
  "overlay-index.html": body(`<header class="header header--transparent" role="banner" style="position:absolute;top:0;left:0;right:0;z-index:5"><div class="header__inner page-width"><nav class="header__nav"><a href="/collections/all">Shop</a><a href="/pages/journal">Journal</a></nav><a class="header__logo" href="/">Atelier</a><div class="header__actions"><a href="/search" aria-label="Search">Search</a><a href="/cart" aria-label="Cart">Bag (1)</a></div></div></header>
<main><section class="image-banner" style="height:92vh;background:url('${img(25, 1600, 1000, "Editorial hero")}') center/cover"><div class="image-banner__content"><h1>Quiet luxury for the season</h1><a href="/collections/all" class="button">Discover</a></div></section>
<section class="page-width"><div class="product-list">${products.slice(0, 4).map((p) => `<article class="product-item"><a href="/products/${p.handle}"><img src="${img(p.hue, 500, 650, p.title)}" alt="" width="500" height="650"><span>${p.title}</span></a><span class="price">$${p.price}</span></article>`).join("")}</div></section></main>${footer}`, "overlay"),
  // Horizon (Shopify's default theme since 2025): announcement bar in a <div> section, the header
  // in <header-component> inside a sticky <header> section wrapper, menu and icons on one row.
  "horizon-index.html": body(`<div id="header-group"><div class="shopify-section shopify-section-group-header-group"><div class="section-background"></div><aside class="announcement-bar"><p>Welcome to our store</p></aside></div>
<header class="shopify-section shopify-section-group-header-group header-section"><header-component id="header-component" class="header"><a href="/" class="header__heading-link">Hey Pukeko</a><nav class="menu-list"><a href="/" class="menu-list__link">Home</a><a href="/collections/all" class="menu-list__link">Catalog</a><a href="/pages/contact" class="menu-list__link">Contact</a></nav><div class="header-actions"><a href="/search" class="header-actions__action" aria-label="Search">⌕</a><a href="/account" class="header-actions__action" aria-label="Account">◯</a><a href="/cart" class="header-actions__action" aria-label="Cart">🛍</a></div></header-component></header></div>
<main><section class="hero" style="height:480px;background:url('${img(30, 1600, 480, "Hero")}') center/cover"><h1>Warm homes for the holidays</h1><a class="button" href="/collections/holiday-gifts">Shop gifts</a></section>
<div class="page-width"><ul class="grid">${cardsDawn}</ul></div></main>${footer}`, "horizon"),
  // Minimal theme: plain <header>, no custom elements, product list items.
  "minimal-index.html": body(`<header><a href="/">minimal.</a> <nav><a href="/collections/all">catalog</a> <a href="/cart">cart</a></nav></header>
<main><div class="hero" style="height:380px;background:#f1ede6;display:grid;place-items:center"><h1>New season, same basics.</h1></div>
<ul class="products">${products.map((p) => `<li><a href="/products/${p.handle}"><img src="${img(p.hue, 400, 400, p.title)}" alt="" width="400" height="400"></a><a href="/products/${p.handle}">${p.title}</a> — $${p.price}</li>`).join("")}</ul></main>${footer}`, "minimal"),
};

for (const [name, html] of Object.entries(pages)) writeFileSync(join(out, name), html);
console.log(`wrote ${Object.keys(pages).length} fixtures`);
