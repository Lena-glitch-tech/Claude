/**
 * Languages Glintfox ships: English plus the European languages Shopify's own
 * admin supports. Storefront text follows the shopper's language and the admin
 * follows the merchant's.
 */
export const LANGS = ["en", "de", "fr", "es", "it", "nl", "pt", "pl", "sv", "da", "nb", "fi", "cs"] as const;
export type Lang = (typeof LANGS)[number];

/** Each language's name in that language (for pickers). */
export const LANG_NAMES: Record<Lang, string> = {
  en: "English",
  de: "Deutsch",
  fr: "Français",
  es: "Español",
  it: "Italiano",
  nl: "Nederlands",
  pt: "Português",
  pl: "Polski",
  sv: "Svenska",
  da: "Dansk",
  nb: "Norsk (bokmål)",
  fi: "Suomi",
  cs: "Čeština",
};

/**
 * Maps a locale tag ("pt-BR", "de_AT", "no", "en-GB") to a supported
 * language, or null. Norwegian "no" and "nn" fall back to bokmål.
 */
export function matchLang(tag: string | null | undefined): Lang | null {
  if (!tag) return null;
  const base = tag.trim().toLowerCase().split(/[-_]/)[0];
  const l = base === "no" || base === "nn" ? "nb" : base;
  return (LANGS as readonly string[]).includes(l) ? (l as Lang) : null;
}

/** Best supported language from an Accept-Language header. */
export function langFromAcceptLanguage(header: string | null | undefined): Lang | null {
  if (!header) return null;
  const ranked = header
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { tag, q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { tag } of ranked) {
    const l = matchLang(tag);
    if (l) return l;
  }
  return null;
}
