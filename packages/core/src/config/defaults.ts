import { OCCASION_META } from "../occasions";
import { defaultCopy, occasionLabel, styleLabel } from "../i18n/text";
import type { Devices, GlintfoxConfig, Occasion, Pack, PackElements, Style } from "../types";

export const BOTH: Devices = { desktop: true, mobile: true };

/** Occasion-agnostic element defaults (the storefront parser's fallback; keeps occasion metadata out of the bundle). */
export function baseElements(): PackElements {
  return {
    particles: { on: true, devices: { ...BOTH }, shape: "snow", image: "", density: 45, speed: 40, size: 45, wind: 10, opacity: 85, mobileDensity: 50 },
    header: { on: true, devices: { desktop: true, mobile: false }, kind: "lights", anchor: "header", twinkle: true, size: 50, scroll: "stay" },
    corners: { on: false, devices: { desktop: true, mobile: false }, positions: ["tl", "tr"], frame: false, size: 50, image: "", scroll: "stay" },
    hero: { on: false, devices: { ...BOTH }, selector: "" },
    ribbon: { on: false, devices: { ...BOTH }, kind: "corner", corner: "tr", text: "", endsAt: "", code: "", link: "" },
    badges: { on: false, devices: { ...BOTH }, text: "", rule: { mode: "manual", value: "" }, items: {} },
    cursor: { on: false },
    sound: { on: false, volume: 40 },
  };
}

/** Defaults for a new pack of `occasion` (admin), with copy in `lang`. */
export function defaultElements(occasion: Occasion, style: Style = "flat", lang?: string | null): PackElements {
  const meta = OCCASION_META[occasion];
  const copy = defaultCopy(occasion, style, lang);
  return {
    particles: {
      on: true,
      devices: { ...BOTH },
      shape: meta.particle,
      image: "",
      density: 45,
      speed: 40,
      size: 45,
      wind: 10,
      opacity: 85,
      mobileDensity: 50,
    },
    header: { on: true, devices: { desktop: true, mobile: false }, kind: meta.header, anchor: "header", twinkle: true, size: 50, scroll: "stay" },
    corners: { on: false, devices: { desktop: true, mobile: false }, positions: ["tl", "tr"], frame: false, size: 50, image: "", scroll: "stay" },
    hero: { on: false, devices: { ...BOTH }, selector: "" },
    ribbon: {
      on: meta.sale,
      devices: { ...BOTH },
      kind: meta.sale ? "bar" : "corner",
      corner: "tr",
      text: copy.ribbon,
      endsAt: "",
      code: "",
      link: "",
    },
    badges: { on: false, devices: { ...BOTH }, text: copy.badge, rule: { mode: "manual", value: "" }, items: {} },
    cursor: { on: false },
    sound: { on: false, volume: 40 },
  };
}

/** A new pack with names and default copy in `lang` (the merchant's admin language). */
export function createPack(occasion: Occasion, style: Style, id?: string, lang?: string | null): Pack {
  const meta = OCCASION_META[occasion];
  return {
    id: id ?? `${occasion}-${style}`,
    name: `${occasionLabel(occasion, lang)} · ${styleLabel(style, lang)}`,
    occasion,
    style,
    palette: [...meta.palette],
    targeting: { pages: ["all"], include: [], exclude: [] },
    elements: defaultElements(occasion, style, lang),
  };
}

export function defaultConfig(): GlintfoxConfig {
  return {
    v: 1,
    enabled: false,
    plan: "free",
    planExpiresAt: 0,
    poweredBy: false,
    perf: "auto",
    a11y: { pauseControl: true, textSafe: true, motion: "respect" },
    tz: "UTC",
    activePackId: null,
    packs: [],
    schedule: [],
  };
}

