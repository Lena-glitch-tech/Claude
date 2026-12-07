/**
 * Shopper-facing UI text. English is built in; the app embed passes the
 * shopper's language (`request.locale.iso_code`) and the strings translated by
 * the theme extension's locale files, so no translation table ships in JS.
 */
export const UI = {
  pause: "Pause decorations",
  play: "Play decorations",
  sound: "Play festive sound",
  stop: "Stop festive sound",
  promo: "Promotion",
  copy: "Copy discount code {code}",
  copied: "Copied!",
  copiedSr: "Discount code {code} copied",
  shop: "Shop now",
  dismiss: "Dismiss promotion",
  ends: "Ends in {time}",
  soon: "Ends in less than a minute",
};

export type UiKey = keyof typeof UI;

/** Shopper's language for number and unit formatting. */
export let lang: string | undefined;

export function setUi(l?: string, strings?: Partial<Record<UiKey, string>>): void {
  lang = l;
  for (const k in strings) if (typeof strings[k as UiKey] == "string" && strings[k as UiKey]) UI[k as UiKey] = strings[k as UiKey]!;
}

const NAMED: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };

/**
 * Liquid's `t` filter HTML-escapes translations ("You've" → "You&#39;ve"). The
 * runtime sets text with textContent, so entities must be decoded first or
 * shoppers see them literally.
 */
export function unescapeHtml(s: string): string {
  return s.replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi, (m, e: string) => {
    const k = e.toLowerCase();
    if (k[0] !== "#") return NAMED[k] ?? m;
    const n = k[1] === "x" ? parseInt(k.slice(2), 16) : parseInt(k.slice(1), 10);
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : m;
  });
}

/** Decodes every string of the embed's translated UI text. */
export function decodeStrings<T extends Record<string, unknown>>(strings?: T): T | undefined {
  if (!strings) return strings;
  const out: Record<string, unknown> = {};
  for (const k in strings) out[k] = typeof strings[k] == "string" ? unescapeHtml(strings[k] as string) : strings[k];
  return out as T;
}

/** UI text with its one placeholder ({code} or {time}) filled. */
export const tx = (k: UiKey, v = "") => UI[k].replace(/\{\w+\}/, v);
