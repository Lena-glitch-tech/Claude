import { CARTOON_PUNS, OCCASION_META, STYLE_META } from "../occasions";
import type { Devices, FestoonConfig, Occasion, Pack, PackElements, Style } from "../types";

export const BOTH: Devices = { desktop: true, mobile: true };

/** Occasion-agnostic element defaults (the storefront parser's fallback; keeps occasion metadata out of the bundle). */
export function baseElements(): PackElements {
  return {
    particles: { on: true, devices: { ...BOTH }, shape: "snow", image: "", density: 45, speed: 40, size: 45, wind: 10, opacity: 85, mobileDensity: 50 },
    header: { on: true, devices: { desktop: true, mobile: false }, kind: "lights", anchor: "header", twinkle: true, size: 50 },
    corners: { on: false, devices: { desktop: true, mobile: false }, positions: ["tl", "tr"], frame: false, size: 50, image: "" },
    hero: { on: false, devices: { ...BOTH }, selector: "" },
    ribbon: { on: false, devices: { ...BOTH }, kind: "corner", corner: "tr", text: "", endsAt: "", code: "", link: "" },
    badges: { on: false, devices: { ...BOTH }, text: "", rule: { mode: "manual", value: "" }, items: {} },
    cursor: { on: false },
    sound: { on: false, volume: 40 },
  };
}

/** Defaults for a new pack of `occasion` (admin). */
export function defaultElements(occasion: Occasion): PackElements {
  const meta = OCCASION_META[occasion];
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
    header: { on: true, devices: { desktop: true, mobile: false }, kind: meta.header, anchor: "header", twinkle: true, size: 50 },
    corners: { on: false, devices: { desktop: true, mobile: false }, positions: ["tl", "tr"], frame: false, size: 50, image: "" },
    hero: { on: false, devices: { ...BOTH }, selector: "" },
    ribbon: {
      on: meta.sale,
      devices: { ...BOTH },
      kind: meta.sale ? "bar" : "corner",
      corner: "tr",
      text: meta.ribbon,
      endsAt: "",
      code: "",
      link: "",
    },
    badges: { on: false, devices: { ...BOTH }, text: meta.badge, rule: { mode: "manual", value: "" }, items: {} },
    cursor: { on: false },
    sound: { on: false, volume: 40 },
  };
}

export function createPack(occasion: Occasion, style: Style, id?: string): Pack {
  const meta = OCCASION_META[occasion];
  const els = defaultElements(occasion);
  return {
    id: id ?? `${occasion}-${style}`,
    name: `${meta.label} · ${STYLE_META[style]?.label ?? style}`,
    occasion,
    style,
    palette: [...meta.palette],
    targeting: { pages: ["all"], include: [], exclude: [] },
    elements: style === "cartoon" ? { ...els, ribbon: { ...els.ribbon, text: CARTOON_PUNS[occasion] ?? els.ribbon.text } } : els,
  };
}

export function defaultConfig(): FestoonConfig {
  return {
    v: 1,
    enabled: false,
    plan: "free",
    planExpiresAt: 0,
    poweredBy: true,
    perf: "auto",
    a11y: { pauseControl: true, textSafe: true, motion: "respect" },
    tz: "UTC",
    activePackId: null,
    packs: [],
    schedule: [],
  };
}

