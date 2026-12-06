// Builds the storefront runtime into the theme app extension's assets/ and
// into public/glintfox/ (used by the admin's storefront preview).
//   node packages/runtime/build.mjs           build
//   node packages/runtime/build.mjs --check   build + enforce size budgets
import { build } from "esbuild";
import { gzipSync } from "node:zlib";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, existsSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "../..");
const assets = join(repo, "extensions/glintfox-theme/assets");
const pub = join(repo, "public/glintfox");
// Style ids and occasion → motif ids come from @glintfox/core.
const cacheDir = join(repo, "node_modules/.cache/glintfox");
mkdirSync(cacheDir, { recursive: true });
await build({ entryPoints: [join(repo, "packages/core/src/index.ts")], bundle: true, format: "esm", platform: "neutral", outfile: join(cacheDir, "core-build.mjs"), logLevel: "silent" });
const core = await import(pathToFileURL(join(cacheDir, "core-build.mjs")).href + `?t=${Date.now()}`);
const STYLES = core.STYLES;
/** Motifs a header kind draws on its own, shipped with the occasions that default to it. */
const EXTRA_ART = { christmas: ["stockingKnit", "stockingDots"] };
// Style chunks load on idle after `load`, one per page; the ornament art is split out per occasion.
// Art chunks hold one occasion's ornaments and load in parallel with the style.
const BUDGET = { core: 16 * 1024, style: 12 * 1024, art: 8 * 1024, boost: 12 * 1024, promo: 6 * 1024 };
const version = JSON.parse(readFileSync(join(repo, "package.json"), "utf8")).version;

const common = {
  bundle: true,
  minify: true,
  format: "iife",
  target: ["chrome90", "safari14", "firefox90", "edge90"],
  legalComments: "none",
  logLevel: "warning",
  alias: { "@glintfox/core": join(repo, "packages/core/src/index.ts") },
  define: { __VERSION__: JSON.stringify(version) },
};

mkdirSync(assets, { recursive: true });
// Drop chunks of styles that no longer exist (renamed styles).
for (const dir of [assets, pub]) {
  if (!existsSync(dir)) continue;
  for (const f of readdirSync(dir)) {
    const m = /^glintfox-style-([a-z]+)\.js$/.exec(f);
    if (m && !STYLES.includes(m[1])) rmSync(join(dir, f));
  }
}
mkdirSync(pub, { recursive: true });

await build({ ...common, define: { ...common.define, __GLINTFOX_LEAN__: "true" }, entryPoints: [join(here, "src/storefront.ts")], outfile: join(assets, "glintfox.js") });
for (const s of STYLES) {
  await build({
    ...common,
    stdin: {
      contents: `import kit from "./src/styles/${s}";
        var w = window; if (w.Glintfox && w.Glintfox.registerStyle) w.Glintfox.registerStyle(kit);
        else (w.__glintfoxStyles = w.__glintfoxStyles || []).push(kit);`,
      resolveDir: here,
      loader: "ts",
    },
    outfile: join(assets, `glintfox-style-${s}.js`),
  });
}

for (const occasion of core.OCCASIONS) {
  const ids = [...new Set([...core.OCCASION_MOTIFS[occasion], ...(EXTRA_ART[occasion] ?? [])])];
  await build({
    ...common,
    stdin: {
      contents: `import { ${ids.join(", ")} } from "./src/art/library";
        var m = { ${ids.map((id) => `${id}: ${id}()`).join(", ")} }, w = window;
        if (w.Glintfox && w.Glintfox.registerArt) w.Glintfox.registerArt(${JSON.stringify(occasion)}, m);
        else (w.__glintfoxArt = w.__glintfoxArt || []).push([${JSON.stringify(occasion)}, m]);`,
      resolveDir: here,
      loader: "ts",
    },
    outfile: join(assets, `glintfox-art-${occasion}.js`),
  });
}

// Boosters (free-shipping lights, catch-a-deal, advent calendar, deadlines): loaded only when one is on.
await build({
  ...common,
  stdin: {
    contents: `import { mountBoost, testGroup, southFor } from "./src/boost";
      var w = window; w.Glintfox = w.Glintfox || {}; w.Glintfox.boost = mountBoost; w.Glintfox.group = testGroup; w.Glintfox.south = southFor;`,
    resolveDir: here,
    loader: "ts",
  },
  outfile: join(assets, "glintfox-boost.js"),
});

// Promo ribbon and bar with its countdown: loaded only when a pack shows the ribbon.
await build({
  ...common,
  stdin: {
    contents: `import { mountRibbon } from "./src/elements/ribbon";
      import { setUi } from "./src/i18n";
      var w = window; w.Glintfox = w.Glintfox || {}; w.Glintfox.promo = mountRibbon; w.Glintfox.promoUi = setUi;`,
    resolveDir: here,
    loader: "ts",
  },
  outfile: join(assets, "glintfox-promo.js"),
});

// Placement-editor bridge: admin only (public/glintfox), never shipped to storefronts.
await build({ ...common, entryPoints: [join(here, "src/preview-bridge.ts")], outfile: join(pub, "glintfox-preview.js") });

const rows = [];
let failed = false;
for (const f of readdirSync(assets)) {
  if (!f.endsWith(".js") && !f.endsWith(".png")) continue;
  copyFileSync(join(assets, f), join(pub, f));
  if (!f.endsWith(".js")) continue;
  const buf = readFileSync(join(assets, f));
  const gz = gzipSync(buf, { level: 9 }).length;
  const budget = f === "glintfox.js" ? BUDGET.core : f === "glintfox-boost.js" ? BUDGET.boost : f === "glintfox-promo.js" ? BUDGET.promo : f === "glintfox-countdown.js" ? BUDGET.style : f.startsWith("glintfox-art-") ? BUDGET.art : BUDGET.style;
  const ok = gz <= budget;
  if (!ok) failed = true;
  rows.push(`${ok ? "✓" : "✗"} ${f.padEnd(34)} ${(buf.length / 1024).toFixed(1).padStart(6)} KB  ${(gz / 1024).toFixed(1).padStart(5)} KB gz  (budget ${budget / 1024} KB)`);
}
console.log(rows.join("\n"));
if (process.argv.includes("--check") && failed) {
  console.error("Size budget exceeded");
  process.exit(1);
}
if (!existsSync(join(assets, "glintfox.js"))) process.exit(1);
