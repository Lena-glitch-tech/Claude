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
  credit: "Decorations powered by Festoon (opens in a new tab)",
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

/** UI text with its one placeholder ({code} or {time}) filled. */
export const tx = (k: UiKey, v = "") => UI[k].replace(/\{\w+\}/, v);
