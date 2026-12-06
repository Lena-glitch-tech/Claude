// Lighthouse before/after: what does Glintfox cost a storefront?
//
//   npm run lighthouse                         local fixtures (Dawn-like), mobile, median of 5
//   npm run lighthouse -- --runs 9 --desktop
//   npm run lighthouse -- --url https://your-store.myshopify.com/
//       Real store: "before" is ?glintfox=off (the embed bails out immediately),
//       "after" is the store as shoppers see it with the app embed on.
//
// Writes reports/lighthouse.md and reports/lighthouse.json. Fails (exit 1)
// when any pack costs more than --budget points (default 2).
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import lighthouse from "lighthouse";
import * as chromeLauncher from "chrome-launcher";
import { chromium } from "playwright";

const args = process.argv.slice(2);
const opt = (name, def) => {
  const i = args.indexOf(`--${name}`);
  return i < 0 ? def : args[i + 1];
};
const RUNS = Number(opt("runs", 5));
const BUDGET = Number(opt("budget", 2));
const DESKTOP = args.includes("--desktop");
// "devtools" applies real network/CPU throttling while the page loads. Lantern
// ("simulate") replays a fast unthrottled trace and, on a tiny localhost page
// where `load` fires before first paint, wrongly counts idle-loaded requests as
// render-critical. Use --throttling simulate to get PageSpeed-style numbers.
const THROTTLING = opt("throttling", "devtools");
const REAL = opt("url", null);
const PORT = 4175;
const repo = join(dirname(fileURLToPath(import.meta.url)), "..");

const ALL = "particles,header,corners,hero,ribbon,badges";
const withParam = (url, q) => url + (url.includes("?") ? "&" : "?") + q;
const scenarios = REAL
  ? [
      { name: "before (glintfox=off)", url: withParam(REAL, "glintfox=off"), baseline: true },
      { name: "after (live)", url: REAL },
    ]
  : [
      { name: "baseline: no Glintfox", url: `http://localhost:${PORT}/dawn-index.html`, baseline: true },
      { name: "Christmas · Luxe · all elements", url: `http://localhost:${PORT}/dawn-index.html?pack=christmas-luxe&els=${ALL}` },
      { name: "Christmas · Classic · all elements", url: `http://localhost:${PORT}/dawn-index.html?pack=christmas-classic&els=${ALL}` },
      { name: "Christmas · Flat · particles+header+corners", url: `http://localhost:${PORT}/dawn-index.html?pack=christmas-flat&els=particles,header,corners` },
      { name: "Christmas · Kawaii · all elements + every booster", url: `http://localhost:${PORT}/dawn-index.html?pack=christmas-kawaii&els=${ALL}&boost=ship,gift,cutoff,advent,deadline,catch,stats&cart=6000` },
      { name: "Halloween · Cartoon · bats + ribbon (daily countdown)", url: `http://localhost:${PORT}/dawn-index.html?pack=halloween-cartoon&els=particles,header,corners,ribbon&repeat=1` },
      { name: "Black Friday · Retro · ribbon+badges", url: `http://localhost:${PORT}/dawn-index.html?pack=black-friday-retro&els=ribbon,badges,particles` },
      { name: "Product page · Christmas · Luxe", url: `http://localhost:${PORT}/dawn-product.html?pack=christmas-luxe&els=${ALL}`, compareTo: `http://localhost:${PORT}/dawn-product.html` },
    ];

const median = (xs) => {
  const s = [...xs].sort((a, b) => a - b);
  return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
};

let server;
if (!REAL) server = await (await import("./fixture-server.mjs")).start(PORT);

const chrome = await chromeLauncher.launch({ chromePath: chromium.executablePath(), chromeFlags: ["--headless=new", "--no-sandbox", "--disable-gpu"] });
const config = DESKTOP ? (await import("lighthouse/core/config/desktop-config.js")).default : undefined;

async function measure(url) {
  const rows = [];
  for (let i = 0; i < RUNS; i++) {
    const r = await lighthouse(url, { port: chrome.port, onlyCategories: ["performance"], logLevel: "error", throttlingMethod: THROTTLING }, config);
    const a = r.lhr.audits;
    rows.push({
      score: Math.round(r.lhr.categories.performance.score * 100),
      fcp: a["first-contentful-paint"].numericValue,
      lcp: a["largest-contentful-paint"].numericValue,
      tbt: a["total-blocking-time"].numericValue,
      cls: a["cumulative-layout-shift"].numericValue,
      si: a["speed-index"].numericValue,
    });
  }
  const m = {};
  for (const k of Object.keys(rows[0])) m[k] = median(rows.map((r) => r[k]));
  return { median: m, runs: rows };
}

const results = [];
const cache = new Map();
try {
  for (const s of scenarios) {
    process.stdout.write(`${s.name} … `);
    const res = await measure(s.url);
    cache.set(s.url, res);
    results.push({ ...s, ...res });
    console.log(`score ${res.median.score}`);
  }
  for (const s of results) {
    if (s.compareTo && !cache.has(s.compareTo)) {
      process.stdout.write(`baseline for ${s.compareTo} … `);
      cache.set(s.compareTo, await measure(s.compareTo));
      console.log(`score ${cache.get(s.compareTo).median.score}`);
    }
  }
} finally {
  await chrome.kill();
  server?.close();
}

const base = results.find((r) => r.baseline);
const fmt = (ms) => `${Math.round(ms)} ms`;
const lines = [
  `# Lighthouse: Glintfox before / after`,
  ``,
  `${REAL ? `Store: ${new URL(REAL).host}` : "Local Dawn-like fixture (tests/fixtures), served by scripts/fixture-server.mjs"} · ${DESKTOP ? "desktop" : "mobile (simulated Moto G Power, slow 4G)"} preset · ${THROTTLING} throttling · median of ${RUNS} runs · Lighthouse ${(await import("lighthouse/package.json", { with: { type: "json" } })).default.version} · ${new Date().toISOString().slice(0, 10)}`,
  ``,
  `| Scenario | Score | Δ | FCP | LCP | TBT | CLS |`,
  `|---|---:|---:|---:|---:|---:|---:|`,
];
let worst = 0;
for (const r of results) {
  const ref = r.compareTo ? cache.get(r.compareTo).median : base.median;
  const d = r.median.score - ref.score;
  if (!r.baseline) worst = Math.min(worst, d);
  lines.push(`| ${r.name} | ${r.median.score} | ${r.baseline ? "—" : (d > 0 ? "+" : "") + d} | ${fmt(r.median.fcp)} | ${fmt(r.median.lcp)} | ${fmt(r.median.tbt)} | ${r.median.cls.toFixed(3)} |`);
}
for (const [url, res] of cache) {
  if (results.some((r) => r.url === url)) continue;
  lines.push(`| baseline: ${new URL(url).pathname} | ${res.median.score} | — | ${fmt(res.median.fcp)} | ${fmt(res.median.lcp)} | ${fmt(res.median.tbt)} | ${res.median.cls.toFixed(3)} |`);
}
lines.push("", `Budget: at most ${BUDGET} points lost. Worst: ${worst}. ${-worst <= BUDGET ? "✅ within budget" : "❌ over budget"}`, "");
mkdirSync(join(repo, "reports"), { recursive: true });
writeFileSync(join(repo, "reports/lighthouse.md"), lines.join("\n"));
writeFileSync(join(repo, "reports/lighthouse.json"), JSON.stringify({ runs: RUNS, desktop: DESKTOP, results, baselines: Object.fromEntries(cache) }, null, 2));
console.log("\n" + lines.join("\n"));
process.exit(-worst <= BUDGET ? 0 : 1);
