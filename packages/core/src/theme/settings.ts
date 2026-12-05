/**
 * Helpers that read the merchant's theme `config/settings_data.json`
 * (fetched in the admin via GraphQL `theme.files`). Pure functions: tested
 * against fixtures shaped like Dawn and other Online Store 2.0 themes.
 */
import { contrast, luminance, normalizeHex, saturation } from "../color";

/** settings_data.json starts with a /* … *\/ banner comment; strip it and parse. */
export function parseSettingsData(text: string): Record<string, unknown> | null {
  try {
    return JSON.parse(text.replace(/^﻿?\s*\/\*[\s\S]*?\*\//, ""));
  } catch {
    return null;
  }
}

function currentSettings(data: Record<string, unknown>): Record<string, unknown> {
  const current = data.current;
  if (typeof current === "string") {
    const presets = (data.presets ?? {}) as Record<string, Record<string, unknown>>;
    return presets[current] ?? {};
  }
  return (current ?? {}) as Record<string, unknown>;
}

/** Collects colors from every key mentioning color/accent/button/background/text. */
function collectColors(node: unknown, key: string, out: Map<string, number>, depth = 0): void {
  if (depth > 8 || node == null) return;
  if (typeof node === "string") {
    const hex = normalizeHex(node);
    if (hex && /colou?r|accent|button|background|text|foreground|primary|secondary/i.test(key)) {
      const weight = /accent|button|primary/i.test(key) ? 3 : 1;
      out.set(hex, (out.get(hex) ?? 0) + weight);
    }
    return;
  }
  if (typeof node === "object") {
    if (Array.isArray(node)) node.forEach((v) => collectColors(v, key, out, depth + 1));
    else for (const [k, v] of Object.entries(node)) if (k !== "blocks" && k !== "sections") collectColors(v, k + " " + key, out, depth + 1);
  }
}

function distance(a: string, b: string): number {
  const pa = normalizeHex(a)!;
  const pb = normalizeHex(b)!;
  let d = 0;
  for (let i = 1; i < 7; i += 2) d += Math.abs(parseInt(pa.slice(i, i + 2), 16) - parseInt(pb.slice(i, i + 2), 16));
  return d;
}

export interface PaletteSuggestion {
  /** Brand-like colors, most prominent first (2–4). */
  palette: string[];
  background: string | null;
  text: string | null;
}

/** Suggests a decor palette from theme settings: saturated brand colors first, near-white/black excluded. */
export function suggestPalette(settingsDataText: string): PaletteSuggestion | null {
  const data = parseSettingsData(settingsDataText);
  if (!data) return null;
  const colors = new Map<string, number>();
  collectColors(currentSettings(data), "", colors);
  if (!colors.size) return null;

  const all = [...colors.entries()];
  const lightest = all.map(([c]) => c).sort((a, b) => luminance(b) - luminance(a))[0];
  const darkest = all.map(([c]) => c).sort((a, b) => luminance(a) - luminance(b))[0];

  const ranked = all
    .filter(([c]) => luminance(c) < 0.9 && luminance(c) > 0.015)
    .sort((a, b) => b[1] * (0.4 + saturation(b[0])) - a[1] * (0.4 + saturation(a[0])))
    .map(([c]) => c);

  const palette: string[] = [];
  for (const c of ranked) {
    if (palette.every((p) => distance(p, c) > 60)) palette.push(c);
    if (palette.length === 4) break;
  }
  if (palette.length < 2 && darkest && !palette.includes(darkest)) palette.push(darkest);
  if (palette.length < 2 && lightest && !palette.includes(lightest)) palette.push(lightest);
  return {
    palette,
    background: lightest ?? null,
    text: darkest && lightest && contrast(darkest, lightest) >= 4.5 ? darkest : null,
  };
}

/**
 * Whether the Glintfox app embed is switched on in the theme. The theme editor
 * stores app embeds under `current.blocks` with a type like
 * "shopify://apps/<app>/blocks/glintfox-embed/<uuid>".
 */
export function isEmbedEnabled(settingsDataText: string, blockHandle = "glintfox-embed"): boolean {
  const data = parseSettingsData(settingsDataText);
  if (!data) return false;
  const blocks = (currentSettings(data).blocks ?? {}) as Record<string, { type?: string; disabled?: boolean }>;
  return Object.values(blocks).some(
    (b) => typeof b?.type === "string" && b.type.includes(`/blocks/${blockHandle}/`) && b.disabled !== true,
  );
}

/** Theme editor deep link that opens App embeds with Glintfox pre-selected. */
export function embedDeepLink(shop: string, apiKey: string, blockHandle = "glintfox-embed"): string {
  const store = shop.replace(/\.myshopify\.com$/, "");
  return `https://admin.shopify.com/store/${store}/themes/current/editor?context=apps&activateAppId=${apiKey}/${blockHandle}`;
}
