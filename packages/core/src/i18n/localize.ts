import type { Pack } from "../types";

/**
 * Swaps a pack's ribbon and badge text for the shopper's language, using the
 * pack's `tr` maps (filled by the admin). `lang` is Shopify's
 * `request.locale.iso_code` ("de", "pt-BR", "en"). Untranslated text stays.
 */
export function localizePack(p: Pack, lang: string | undefined): Pack {
  if (!lang) return p;
  const l = lang.toLowerCase();
  const base = l.split("-")[0];
  const get = (tr?: Record<string, string>) => tr && (tr[l] || tr[base] || (base == "no" || base == "nn" ? tr.nb : ""));
  const r = p.elements.ribbon;
  const b = p.elements.badges;
  const rt = get(r.tr);
  const bt = get(b.tr);
  if (!rt && !bt) return p;
  const items: Record<string, string> = {};
  // Items hold resolved text: the badge text itself, or the "{discount}" template filled with "-30%".
  for (const h in b.items) {
    const v = b.items[h];
    items[h] = !bt ? v : v == b.text ? bt : b.text.includes("{discount}") ? bt.replace("{discount}", v.match(/-\d+%/)?.[0] ?? "").trim() : v;
  }
  return { ...p, elements: { ...p.elements, ribbon: { ...r, text: rt || r.text }, badges: { ...b, text: bt || b.text, items } } };
}
