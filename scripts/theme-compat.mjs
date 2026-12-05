// Compatibility check against real Shopify themes: loads each theme's public demo store,
// adds the Glintfox embed exactly as blocks/glintfox-embed.liquid renders it (runtime
// served from this checkout), and measures what shoppers would see.
//
//   npm run build:runtime && node scripts/theme-compat.mjs [theme ...] [--shots=dir] [--pack=christmas-classic]
//
// Needs network access to theme-<name>-demo.myshopify.com. Not part of CI: demo stores change.
import { chromium } from "playwright";
import { mkdirSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildConfig } from "./fixture-server.mjs";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (k, d) => args.find((a) => a.startsWith(`--${k}=`))?.split("=")[1] ?? d;
const FREE = ["dawn", "horizon", "refresh", "sense", "craft", "studio", "taste", "crave", "colorblock", "ride", "origin", "publisher", "spotlight", "trade"];
const themes = args.filter((a) => !a.startsWith("--"));
const shots = opt("shots", "");
if (shots) mkdirSync(shots, { recursive: true });

const q = new URLSearchParams({ pack: opt("pack", "christmas-classic"), els: "particles,header,corners" });
q.set("mobile-all", "");
const cfg = buildConfig(q);

function embed(path) {
  const data = { cfg, ctx: { t: path.includes("/products/") ? "product" : "index", p: path, c: "US", d: false, b: "/__gf/glintfox.js", x: { pine: "/__gf/glintfox-pine.png", bokeh: "/__gf/glintfox-bokeh.png" } } };
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  const loader = `(function(){function l(){var s=document.createElement("script");s.src="/__gf/glintfox.js";s.async=true;document.head.appendChild(s)}function i(){"requestIdleCallback"in window?requestIdleCallback(l,{timeout:3000}):setTimeout(l,200)}document.readyState==="complete"?i():addEventListener("load",i,{once:true})})()`;
  return `<script type="application/json" id="glintfox-data">${json}</script><script>${loader}</script>`;
}

/** Everything measured in the page: where the decor landed and what it overlaps. */
function measure() {
  const vis = (n) => { const r = n.getBoundingClientRect(); return r.width > 1 && r.height > 1 && (!n.checkVisibility || n.checkVisibility({ opacityProperty: true, visibilityProperty: true })); };
  const box = (r) => [r.left, r.top, r.width, r.height].map(Math.round);
  // Overlap of more than 2px: a garland wire touching a control's edge is not covering it.
  const hit = (a, b) => a.left + 2 < b.right && a.right - 2 > b.left && a.top + 2 < b.bottom && a.bottom - 2 > b.top;
  const fx = document.querySelector(".gf-fx");
  const hd = document.querySelector(".gf-hd");
  const art = hd ? [...hd.querySelectorAll("svg path")].map((p) => p.getBoundingClientRect()).filter((r) => r.width > 0 && r.bottom > 0) : [];
  const corners = [...document.querySelectorAll(".gf-cn")].map((n) => ({ pos: n.dataset.pos, shown: getComputedStyle(n).display !== "none", r: n.getBoundingClientRect() }));
  // Controls a shopper can see and use: any decor drawn over one is a failure.
  const controls = [...document.querySelectorAll("a[href], button, input:not([type=hidden]), summary, select, [role=button]")].filter((n) => !n.closest(".gf-root") && vis(n)).map((n) => ({ n, r: n.getBoundingClientRect() })).filter(({ r }) => r.bottom > 0 && r.top < innerHeight)
    // Not small controls: whole product images or cards that are links, and skip links (clipped until focused).
    .filter(({ n, r }) => !(r.width > 300 && r.height > 150) && !/skip/i.test(String(n.className)) && getComputedStyle(n).clip !== "rect(0px, 0px, 0px, 0px)");
  const drawn = [...art, ...corners.filter((c) => c.shown).map((c) => c.r)];
  const covered = controls.filter(({ r }) => drawn.some((d) => hit(d, r))).map(({ n, r }) => `${n.tagName.toLowerCase()}${n.className && typeof n.className === "string" ? "." + n.className.trim().split(/\s+/)[0] : ""} ${box(r)}`);
  const g = window.Glintfox?.scene;
  return {
    mounted: !!fx,
    hidden: !!fx?.classList.contains("gf-hide"),
    header: g?.ctx?.root ? (() => { const h = g.find?.("header"); return h ? { sel: h.tagName.toLowerCase() + (h.id ? "#" + h.id : h.className ? "." + String(h.className).trim().split(/\s+/)[0] : ""), box: box(h.getBoundingClientRect()) } : null; })() : null,
    garland: hd ? { box: box(hd.getBoundingClientRect()), from: Math.round(Math.min(...art.map((r) => r.left))), to: Math.round(Math.max(...art.map((r) => r.right))), pieces: art.length } : null,
    corners: corners.map((c) => ({ pos: c.pos, shown: c.shown, box: box(c.r) })),
    covered: [...new Set(covered)].slice(0, 6),
    width: innerWidth,
  };
}

async function check(browser, theme, device) {
  const origin = `https://theme-${theme}-demo.myshopify.com`;
  const ctx = await browser.newContext(device === "mobile" ? { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 } : { viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => (e.stack || "").includes("__gf") && errors.push(e.message));
  await page.route("**/__gf/**", (r) => {
    const f = new URL(r.request().url()).pathname.replace("/__gf/", "");
    r.fulfill({ body: readFileSync(join(repo, "extensions/glintfox-theme/assets", f)), contentType: f.endsWith(".js") ? "text/javascript" : "image/png" });
  });
  await page.route((u) => u.origin === origin && !u.pathname.includes("."), async (r) => {
    if (r.request().resourceType() !== "document") return r.continue();
    const res = await r.fetch();
    const html = (await res.text()).replace(/<\/body>/i, `${embed(new URL(r.request().url()).pathname)}</body>`);
    r.fulfill({ response: res, body: html, headers: { ...res.headers(), "content-security-policy": "" } });
  });
  const out = [];
  try {
    await page.goto(origin + "/", { waitUntil: "load", timeout: 45000 });
    const product = await page.evaluate(() => (document.querySelector("main a[href*='/products/']") ?? document.querySelector("a[href*='/products/']"))?.pathname);
    for (const path of ["/", product].filter(Boolean)) {
      if (path !== "/") await page.goto(origin + path, { waitUntil: "load", timeout: 45000 });
      await page.waitForSelector(".gf-fx", { state: "attached", timeout: 10000 }).catch(() => {});
      await page.waitForTimeout(1500);
      const m = await page.evaluate(measure);
      if (shots) await page.screenshot({ path: join(shots, `${theme}-${device}-${path === "/" ? "home" : "product"}.png`) });
      // Open the cart (drawer themes): decor must step aside, then come back.
      let drawer = "n/a";
      let scrolled = null;
      if (path === "/") {
        // Scrolled down: top corners follow the header (sticky) or go to the very top (header gone).
        await page.mouse.wheel(0, 1400);
        await page.waitForTimeout(1200);
        scrolled = await page.evaluate(() => {
          const h = window.Glintfox?.scene?.find?.("header")?.getBoundingClientRect();
          const want = h && h.bottom > 0 ? Math.round(h.bottom) : 0;
          const cs = [...document.querySelectorAll(".gf-cn")].filter((n) => n.dataset.pos[0] === "t").map((n) => ({ top: Math.round(n.getBoundingClientRect().top), shown: getComputedStyle(n).display !== "none" }));
          return { want, ok: cs.every((c) => c.shown && Math.abs(c.top - want) <= 2), cs };
        });
        if (shots) await page.screenshot({ path: join(shots, `${theme}-${device}-scrolled.png`) });
        await page.mouse.wheel(0, -1400);
        await page.waitForTimeout(800);
        const url = page.url();
        const cart = page.locator("#cart-icon-bubble, a[href$='/cart']:visible, button[aria-controls*='cart']:visible, [data-cart-drawer-toggle]:visible").first();
        if (await cart.count()) {
          await cart.click({ timeout: 4000 }).catch(() => {});
          await page.waitForTimeout(1200);
          if (page.url() === url) {
            const open = await page.evaluate(() => document.querySelector(".gf-fx")?.classList.contains("gf-hide"));
            await page.keyboard.press("Escape");
            await page.waitForTimeout(1200);
            const back = await page.evaluate(() => !document.querySelector(".gf-fx")?.classList.contains("gf-hide"));
            drawer = `${open ? "hides" : "STAYS"} / ${back ? "returns" : "STUCK HIDDEN"}`;
          } else {
            drawer = "cart page";
            await page.goBack();
          }
        }
      }
      out.push({ theme, device, page: path === "/" ? "home" : "product", ...m, drawer, scrolled, errors: [...errors] });
      errors.length = 0;
    }
  } catch (e) {
    out.push({ theme, device, failed: String(e.message).split("\n")[0] });
  }
  await ctx.close();
  return out;
}

// Behind an HTTPS proxy (CI, sandboxes) the browser needs telling; route.fetch goes through it too.
const proxy = process.env.HTTPS_PROXY || process.env.https_proxy;
const browser = await chromium.launch(proxy ? { proxy: { server: proxy } } : {});
const rows = [];
for (const theme of themes.length ? themes : FREE) for (const device of ["desktop", "mobile"]) rows.push(...(await check(browser, theme, device)));
await browser.close();

for (const r of rows) {
  if (r.failed) { console.log(`✗ ${r.theme} ${r.device}: ${r.failed}`); continue; }
  const problems = [];
  if (!r.mounted) problems.push("not mounted");
  if (r.hidden) problems.push("decor hidden on load");
  if (!r.header) problems.push("no header found");
  if (r.garland && (r.garland.from > 80 || r.garland.to < r.width - 80)) problems.push(`garland ${r.garland.from}–${r.garland.to} of ${r.width}`);
  if (!r.garland) problems.push("no garland");
  for (const c of r.corners) if (!c.shown) problems.push(`corner ${c.pos} hidden`);
  if (r.covered.length) problems.push(`covers ${r.covered.join(", ")}`);
  if (r.drawer.includes("STAY") || r.drawer.includes("STUCK")) problems.push(`cart drawer: ${r.drawer}`);
  if (r.scrolled && !r.scrolled.ok) problems.push(`after scrolling, corners at ${r.scrolled.cs.map((c) => (c.shown ? c.top : "hidden")).join(",")} (want ${r.scrolled.want})`);
  if (r.errors.length) problems.push(`errors: ${r.errors.join(" | ")}`);
  console.log(`${problems.length ? "✗" : "✓"} ${r.theme.padEnd(11)} ${r.device.padEnd(7)} ${r.page.padEnd(7)} header=${r.header?.sel ?? "-"} ${JSON.stringify(r.header?.box ?? null)} garland=${JSON.stringify(r.garland?.box ?? null)} corners=${r.corners.map((c) => `${c.pos}${c.shown ? "@" + c.box[1] : ":hidden"}`).join(",")} drawer=${r.drawer}${problems.length ? "\n    → " + problems.join("; ") : ""}`);
}
