// Builds the storefront runtime into the theme app extension's assets/ and
// into public/festoon/ (used by the admin's storefront preview).
//   node packages/runtime/build.mjs           build
//   node packages/runtime/build.mjs --check   build + enforce size budgets
import { build } from "esbuild";
import { gzipSync } from "node:zlib";
import { copyFileSync, mkdirSync, readFileSync, readdirSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, "../..");
const assets = join(repo, "extensions/festoon-theme/assets");
const pub = join(repo, "public/festoon");
const STYLES = ["classy", "realistic", "doodle", "flat", "retro"];
// Style chunks load on idle after `load`, one per page, so they get more room than the core.
// They carry the full ornament art (about 45 detailed motifs), hence 16 KB.
const BUDGET = { core: 15 * 1024, style: 16 * 1024 };
const version = JSON.parse(readFileSync(join(repo, "package.json"), "utf8")).version;

const common = {
  bundle: true,
  minify: true,
  format: "iife",
  target: ["chrome90", "safari14", "firefox90", "edge90"],
  legalComments: "none",
  logLevel: "warning",
  alias: { "@festoon/core": join(repo, "packages/core/src/index.ts") },
  define: { __VERSION__: JSON.stringify(version) },
};

mkdirSync(assets, { recursive: true });
mkdirSync(pub, { recursive: true });

await build({ ...common, entryPoints: [join(here, "src/storefront.ts")], outfile: join(assets, "festoon.js") });
for (const s of STYLES) {
  await build({
    ...common,
    stdin: {
      contents: `import kit from "./src/styles/${s}";
        var w = window; if (w.Festoon && w.Festoon.registerStyle) w.Festoon.registerStyle(kit);
        else (w.__festoonStyles = w.__festoonStyles || []).push(kit);`,
      resolveDir: here,
      loader: "ts",
    },
    outfile: join(assets, `festoon-style-${s}.js`),
  });
}

// Placement-editor bridge: admin only (public/festoon), never shipped to storefronts.
await build({ ...common, entryPoints: [join(here, "src/preview-bridge.ts")], outfile: join(pub, "festoon-preview.js") });

const rows = [];
let failed = false;
for (const f of readdirSync(assets)) {
  if (!f.endsWith(".js") && !f.endsWith(".png")) continue;
  copyFileSync(join(assets, f), join(pub, f));
  if (!f.endsWith(".js")) continue;
  const buf = readFileSync(join(assets, f));
  const gz = gzipSync(buf, { level: 9 }).length;
  const budget = f === "festoon.js" ? BUDGET.core : BUDGET.style;
  const ok = gz <= budget;
  if (!ok) failed = true;
  rows.push(`${ok ? "✓" : "✗"} ${f.padEnd(28)} ${(buf.length / 1024).toFixed(1).padStart(6)} KB  ${(gz / 1024).toFixed(1).padStart(5)} KB gz  (budget ${budget / 1024} KB)`);
}
console.log(rows.join("\n"));
if (process.argv.includes("--check") && failed) {
  console.error("Size budget exceeded");
  process.exit(1);
}
if (!existsSync(join(assets, "festoon.js"))) process.exit(1);
