import { describe, expect, it } from "vitest";
import { contrast, embedDeepLink, isEmbedEnabled, parseSettingsData, readableOn, suggestPalette } from "../src";

const banner = `/*
 * IMPORTANT: The contents of this file are auto-generated.
 */
`;

const dawnLike = banner + JSON.stringify({
  current: {
    color_schemes: {
      "scheme-1": { settings: { background: "#FFFFFF", text: "#121212", button: "#121212", button_label: "#FFFFFF" } },
      "scheme-2": { settings: { background: "#F3F3F3", text: "#121212", button: "#121212" } },
      "scheme-4": { settings: { background: "#334FB4", text: "#FFFFFF", button: "#FFFFFF" } },
      "scheme-5": { settings: { background: "#C4302B", text: "#FFFFFF", button: "#FFFFFF" } },
    },
    blocks: {
      "123": { type: "shopify://apps/glintfox/blocks/glintfox-embed/9b2c4b1e-aaaa", disabled: false, settings: {} },
      "456": { type: "shopify://apps/other/blocks/chat/1111", disabled: false },
    },
  },
  presets: {},
});

const legacyAccent = JSON.stringify({
  current: "Default",
  presets: { Default: { colors_accent_1: "#0a7d5a", colors_accent_2: "#f2b134", colors_text: "#1a1a1a", colors_background_1: "#fffaf3", blocks: {} } },
});

describe("theme settings", () => {
  it("parses settings_data.json with its banner comment", () => {
    expect(parseSettingsData(dawnLike)).not.toBeNull();
    expect(parseSettingsData("{oops")).toBeNull();
  });

  it("suggests saturated brand colors from Dawn color schemes", () => {
    const s = suggestPalette(dawnLike)!;
    expect(s.palette).toContain("#334fb4");
    expect(s.palette).toContain("#c4302b");
    expect(s.palette).not.toContain("#ffffff");
    expect(s.background).toBe("#ffffff");
    expect(s.text).toBe("#121212");
  });

  it("supports preset-based (legacy accent) settings", () => {
    const s = suggestPalette(legacyAccent)!;
    expect(s.palette.slice(0, 2).sort()).toEqual(["#0a7d5a", "#f2b134"]);
  });

  it("detects the app embed being enabled or disabled", () => {
    expect(isEmbedEnabled(dawnLike)).toBe(true);
    expect(isEmbedEnabled(dawnLike.replace('"disabled":false,"settings"', '"disabled":true,"settings"'))).toBe(false);
    expect(isEmbedEnabled(legacyAccent)).toBe(false);
  });

  it("builds the theme editor deep link", () => {
    expect(embedDeepLink("demo.myshopify.com", "abc123")).toBe(
      "https://admin.shopify.com/store/demo/themes/current/editor?context=apps&activateAppId=abc123/glintfox-embed",
    );
  });

  it("readableOn keeps text at WCAG AA", () => {
    for (const bg of ["#b3202a", "#ffd43b", "#1b1f3b", "#a9cce3", "#e8731c"]) {
      expect(contrast(bg, readableOn(bg))).toBeGreaterThanOrEqual(4.5);
    }
  });
});
