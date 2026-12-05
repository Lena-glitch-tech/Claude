// Generates the Classic style's PNG textures procedurally (original art,
// no photos or third-party assets): a pine garland tile and a bokeh strip.
//   npm run generate:textures
import sharp from "sharp";
import { mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const out = join(dirname(fileURLToPath(import.meta.url)), "../extensions/glintfox-theme/assets");
mkdirSync(out, { recursive: true });

function rng(seed) {
  let s = seed >>> 0;
  return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
}

function pine(w = 192, h = 96, seed = 42) {
  const r = rng(seed);
  const greens = ["#0f3d1f", "#14512a", "#1b6634", "#24753d", "#2f8a4a", "#3d9b57"];
  let needles = "";
  // Back layer: darker, blurred needles for depth; front layer: crisp and lighter.
  for (const [layer, count, blur] of [[0, 520, 1.2], [1, 420, 0], [2, 160, 0]]) {
    let g = "";
    for (let i = 0; i < count; i++) {
      // Needles radiate from a wavy central branch so the tile repeats horizontally.
      const x = r() * w;
      const y = h / 2 + Math.sin((x / w) * Math.PI * 2) * 4 + (r() - 0.5) * 10;
      const a = r() * Math.PI * 2;
      const len = 10 + r() * (layer === 0 ? 26 : 20);
      const c = greens[Math.min(greens.length - 1, Math.floor(r() * 3) + layer * 2)];
      const wdt = (layer === 2 ? 1 : 1.6) + r() * 0.8;
      for (const dx of [0, -w, w]) {
        g += `<line x1="${(x + dx).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + dx + Math.cos(a) * len).toFixed(1)}" y2="${(y + Math.sin(a) * len * 0.85).toFixed(1)}" stroke="${c}" stroke-width="${wdt.toFixed(2)}" stroke-linecap="round"/>`;
      }
    }
    needles += `<g ${blur ? `filter="url(#b${layer})"` : ""} opacity="${layer === 2 ? 0.85 : 1}">${g}</g>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <defs><filter id="b0"><feGaussianBlur stdDeviation="1.2"/></filter>
    <linearGradient id="br" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a2f1b"/><stop offset="1" stop-color="#2b1a0e"/></linearGradient></defs>
    <path d="M0 ${h / 2} ${Array.from({ length: 13 }, (_, i) => `L${(i * w) / 12} ${(h / 2 + Math.sin((i / 12) * Math.PI * 2) * 4).toFixed(1)}`).join(" ")}" stroke="url(#br)" stroke-width="4" fill="none"/>
    ${needles}
    <rect width="${w}" height="${h}" fill="url(#hl)" opacity="0"/>
  </svg>`;
}

function bokeh(w = 768, h = 192, seed = 7) {
  const r = rng(seed);
  const tones = ["#fff4d6", "#ffe3a3", "#ffd27a", "#fff9ee", "#ffc4a8"];
  let dots = "";
  for (let i = 0; i < 46; i++) {
    const rad = 6 + r() * 26;
    dots += `<circle cx="${(r() * w).toFixed(1)}" cy="${(r() * h * 0.8).toFixed(1)}" r="${rad.toFixed(1)}" fill="${tones[(r() * tones.length) | 0]}" opacity="${(0.15 + r() * 0.35).toFixed(2)}" filter="url(#s${rad > 18 ? 2 : 1})"/>`;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}">
    <defs><filter id="s1"><feGaussianBlur stdDeviation="2"/></filter><filter id="s2"><feGaussianBlur stdDeviation="5"/></filter>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="m"><rect width="${w}" height="${h}" fill="url(#fade)"/></mask></defs>
    <g mask="url(#m)">${dots}</g>
  </svg>`;
}

const jobs = [
  ["glintfox-pine.png", pine(), 80],
  ["glintfox-bokeh.png", bokeh(), 70],
];
for (const [name, svg, quality] of jobs) {
  const info = await sharp(Buffer.from(svg)).png({ palette: true, quality, effort: 10, compressionLevel: 9 }).toFile(join(out, name));
  console.log(`${name}: ${info.width}×${info.height}, ${(info.size / 1024).toFixed(1)} KB`);
}
