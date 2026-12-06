// Local storefront fixture server for e2e tests, Lighthouse and visual review.
// Serves tests/fixtures/themes/*.html with the Glintfox app embed injected
// exactly as blocks/glintfox-embed.liquid would render it.
//
//   node scripts/fixture-server.mjs [port]
//   http://localhost:4173/dawn-index.html                       no Glintfox (baseline)
//   http://localhost:4173/dawn-index.html?pack=christmas-classic  default Christmas pack
//   ...&els=particles,header,corners,hero,ribbon,badges         choose elements
//   ...&motion=static  &perf=saver  &country=IN  &cfg=<base64 JSON config>
//   ...&scroll=away                                              garland and corners scroll off with the page
//   ...&boost=ship,gift,catch,advent,deadline,cutoff,stats,south,test  &cart=<cents in cart>  boosters
//   ...&repeat=1|7                                               the ribbon countdown repeats daily / weekly
import { build } from "esbuild";
import { createServer } from "node:http";
import { mkdirSync, readFileSync, existsSync } from "node:fs";
import { dirname, extname, join, normalize } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const repo = join(dirname(fileURLToPath(import.meta.url)), "..");
const cacheDir = join(repo, "node_modules/.cache/glintfox");
mkdirSync(cacheDir, { recursive: true });
const coreFile = join(cacheDir, "core.mjs");
await build({ entryPoints: [join(repo, "packages/core/src/index.ts")], bundle: true, format: "esm", platform: "neutral", outfile: coreFile, logLevel: "silent" });
const core = await import(pathToFileURL(coreFile).href + `?t=${Date.now()}`);

const TYPES = { ".html": "text/html; charset=utf-8", ".css": "text/css", ".js": "text/javascript", ".webp": "image/webp", ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json" };
const ELEMENTS = ["particles", "header", "corners", "hero", "ribbon", "badges", "cursor", "sound"];

export function buildConfig(q) {
  if (q.get("cfg")) return JSON.parse(Buffer.from(q.get("cfg"), "base64").toString("utf8"));
  const [occasion, style] = (q.get("pack") || "christmas-classic").split(/-(?=[a-z]+$)/);
  const pack = core.createPack(occasion, style);
  const els = q.get("els");
  if (els) for (const k of ELEMENTS) pack.elements[k].on = els.split(",").includes(k);
  if (q.get("shape")) pack.elements.particles.shape = q.get("shape");
  if (q.get("size")) pack.elements.particles.size = Number(q.get("size"));
  if (pack.elements.ribbon.on && !q.has("noends")) pack.elements.ribbon.endsAt = new Date(Date.now() + 3 * 864e5 + 3723e3).toISOString();
  // A repeating countdown whose first end has passed: it must run to the next one.
  if (pack.elements.ribbon.on && q.get("repeat")) pack.elements.ribbon.endsAt = `${new Date(Date.now() - 864e5 + 3723e3).toISOString()}/${q.get("repeat")}`;
  if (pack.elements.ribbon.on) pack.elements.ribbon.code = "HOLIDAY20";
  pack.elements.badges.items = { "wool-scarf": "-20%", "pine-candle": pack.elements.badges.text, "gift-box": pack.elements.badges.text };
  for (const k of ["header", "corners"]) {
    if (q.has("mobile-all")) pack.elements[k].devices.mobile = true;
    if (q.get("scroll")) pack.elements[k].scroll = q.get("scroll");
  }
  const cfg = { ...core.defaultConfig(), enabled: true, plan: "growth", poweredBy: !q.has("nocredit"), packs: [pack], activePackId: pack.id };
  if (q.get("motion") === "static") cfg.a11y.motion = "always-static";
  if (q.get("perf")) cfg.perf = q.get("perf");
  // Like publish(): fill default translations for the store's languages.
  if (q.get("lang")) cfg.packs = cfg.packs.map((p) => core.withDefaultTranslations(p, ["en", q.get("lang")]));
  if (q.get("boost")) cfg.boost = fixtureBoost(q.get("boost").split(","));
  const out = core.compileForStorefront(cfg, { plan: "growth", planExpiresAt: 0, now: Date.now(), statsUrl: STATS_URL });
  // Advent extras point at https URLs (the parser only allows those); tests answer them with page.route.
  return out;
}

/** Where ?boost=stats sends numbers: tests intercept it with page.route. */
export const STATS_URL = "https://stats.glintfox.test/api/stats?s=fixture.myshopify.com";
export const FIXTURE_IMAGE = "https://cdn.glintfox.test/door.png";

/** Boosters for ?boost=…: dates relative to today so the advent door and deadline are live. */
function fixtureBoost(on) {
  const day = (n) => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10);
  // Cut-off 2 h 13 min from now in UTC (the fixture shop's timezone), every day; just before midnight near the end of the day.
  const cut = new Date(Math.min(Date.now() + 2 * 3600e3 + 13 * 60e3, Date.parse(day(0) + "T23:59:00Z")));
  return core.parseBoost({
    freeShip: { on: on.includes("ship"), threshold: 50, ...(on.includes("gift") ? { gift: 80, giftText: "a free mug" } : {}) },
    cutoff: { on: on.includes("cutoff"), time: cut.toISOString().slice(11, 16), days: [0, 1, 2, 3, 4, 5, 6], holidays: [] },
    stats: on.includes("stats"),
    catch: { on: on.includes("catch"), code: "CAUGHT10", text: "10% off" },
    advent: {
      on: on.includes("advent"),
      start: day(-2),
      days: 24,
      doors: Array.from({ length: 24 }, (_, i) =>
        i === 2
          ? { text: "Door 3 treat", code: "DOOR3", link: "", image: FIXTURE_IMAGE, product: "wool-scarf", p: { t: "Wool scarf", i: FIXTURE_IMAGE } }
          : { text: `Door ${i + 1} treat`, code: `DOOR${i + 1}`, link: "/collections/all" },
      ),
    },
    deadlines: { on: on.includes("deadline"), items: [{ countries: ["US"], date: day(5), text: "" }, { countries: [], date: day(3), text: "" }] },
    south: on.includes("south"),
    uplift: { on: on.includes("test"), holdout: 50, id: "fixture" },
    currency: "USD",
  });
}

/** The storefront strings Liquid's `| t` would put in ctx.i for this language. */
function uiStrings(lang) {
  const base = lang.split("-")[0];
  const file = [lang, base].map((l) => join(repo, `extensions/glintfox-theme/locales/${l}.json`)).find((f) => existsSync(f));
  if (!file) return {};
  const ui = JSON.parse(readFileSync(file, "utf8")).glintfox.ui;
  return Object.fromEntries(Object.entries(ui).map(([k, v]) => [k.replace(/_(\w)/g, (_, c) => c.toUpperCase()), v]));
}

function embed(q, file) {
  if (!q.has("pack") && !q.has("cfg")) return "";
  const template = file.includes("product") ? "product" : "index";
  const data = {
    cfg: buildConfig(q),
    ctx: {
      t: template,
      p: template === "product" ? "/products/wool-scarf" : "/",
      c: q.get("country") || "US",
      d: false,
      b: "/assets/glintfox.js",
      ...(q.get("lang") ? { l: q.get("lang"), i: uiStrings(q.get("lang")) } : {}),
      x: { pine: "/assets/glintfox-pine.png", bokeh: "/assets/glintfox-bokeh.png" },
    },
  };
  // Mirrors Shopify's json filter: escape "<" so the payload cannot close the script tag.
  // The cart is a cookie so /cart.js (fetched later by the booster) can see it.
  const cart = q.get("cart") ? `<script>document.cookie="fixture_cart=${Number(q.get("cart")) || 0};path=/"</script>` : "";
  const json = JSON.stringify(data).replace(/</g, "\\u003c");
  // Same idle loader as the Liquid embed.
  const loader = `(function(){function l(){var s=document.createElement("script");s.src="/assets/glintfox.js";s.async=true;document.head.appendChild(s)}function i(){"requestIdleCallback"in window?requestIdleCallback(l,{timeout:3000}):setTimeout(l,200)}document.readyState==="complete"?i():addEventListener("load",i,{once:true})})()`;
  return `${cart}<script type="application/json" id="glintfox-data">${json}</script><script>${loader}</script>`;
}

export function start(port = 4173) {
  const server = createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    if (url.pathname === "/cart.js") {
      // Shopify's Ajax cart, as much of it as the free-shipping booster reads.
      const cents = Number(/(?:^|; )fixture_cart=(\d+)/.exec(req.headers.cookie || "")?.[1] || 0);
      res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ total_price: cents, currency: "USD", item_count: cents ? 1 : 0 }));
      return;
    }
    let file;
    if (url.pathname.startsWith("/assets/")) file = join(repo, "extensions/glintfox-theme", normalize(url.pathname));
    else if (url.pathname.startsWith("/fixtures/")) file = join(repo, "tests", normalize(url.pathname));
    else if (url.pathname.startsWith("/glintfox/")) file = join(repo, "public", normalize(url.pathname));
    else file = join(repo, "tests/fixtures/themes", normalize(url.pathname === "/" ? "/dawn-index.html" : url.pathname));
    if (!file.startsWith(repo) || !existsSync(file)) {
      res.writeHead(404).end("not found");
      return;
    }
    let body = readFileSync(file);
    if (extname(file) === ".html") body = Buffer.from(body.toString().replace("<!--GLINTFOX-->", embed(url.searchParams, file)));
    res.writeHead(200, { "content-type": TYPES[extname(file)] ?? "application/octet-stream", "cache-control": "no-cache" });
    res.end(body);
  });
  return new Promise((resolve) => server.listen(port, () => resolve(server)));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const port = Number(process.argv[2] || 4173);
  await start(port);
  console.log(`Fixture storefront on http://localhost:${port}/dawn-index.html?pack=christmas-classic`);
}
