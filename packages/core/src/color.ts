/** Small color helpers shared by admin (palette suggestions) and runtime (style renderers). */

export type RGB = [number, number, number];

const HEX = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i;

/** Normalises "#abc", "abc", "#AABBCC" → "#aabbcc"; returns null when invalid. */
export function normalizeHex(input: unknown): string | null {
  if (typeof input !== "string") return null;
  const m = HEX.exec(input.trim());
  if (!m) return null;
  let h = m[1].toLowerCase();
  if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
  return "#" + h;
}

export function hexToRgb(hex: string): RGB {
  const h = (normalizeHex(hex) ?? "#000000").slice(1);
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

export function rgbToHex([r, g, b]: RGB): string {
  const c = (n: number) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
  return "#" + c(r) + c(g) + c(b);
}

/** Linear mix of two colors, t = 0 → a, t = 1 → b. */
export function mix(a: string, b: string, t: number): string {
  const x = hexToRgb(a);
  const y = hexToRgb(b);
  return rgbToHex([x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t]);
}

export const lighten = (c: string, t: number) => mix(c, "#ffffff", t);
export const darken = (c: string, t: number) => mix(c, "#000000", t);

/** WCAG relative luminance. */
export function luminance(hex: string): number {
  const ch = hexToRgb(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** WCAG contrast ratio between two colors (1–21). */
export function contrast(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Picks black or white text, whichever has the higher contrast on `bg`. */
export function readableOn(bg: string): string {
  return contrast(bg, "#111111") >= contrast(bg, "#ffffff") ? "#111111" : "#ffffff";
}

/** HSL saturation 0–1, used to rank "brand-like" colors. */
export function saturation(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return 0;
  const d = max - min;
  return l > 0.5 ? d / (2 - max - min) : d / (max + min);
}

/** Pulls a color toward a warm cream and down in saturation: used by the Retro style. */
export function vintage(hex: string): string {
  return mix(mix(hex, "#808080", 0.18), "#f1e4c8", 0.22);
}

/** Pushes a color away from grey (amount 0–1): Cartoon and Neon use it. */
export function vivid(hex: string, amount: number): string {
  const rgb = hexToRgb(hex);
  const grey = (rgb[0] + rgb[1] + rgb[2]) / 3;
  return rgbToHex(rgb.map((v) => Math.max(0, Math.min(255, Math.round(grey + (v - grey) * (1 + amount))))) as RGB);
}
