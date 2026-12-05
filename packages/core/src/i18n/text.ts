/**
 * Translated catalogue text (occasion, style and collection names, default
 * promo copy). Admin only: the storefront never imports this, so none of it
 * ships to shoppers' browsers. Promo text reaches the storefront through each
 * pack's `tr` maps instead.
 */
import { COLLECTION_META, type Collection } from "../collections";
import { CARTOON_PUNS, OCCASION_GROUP_LABELS, OCCASION_META, STYLE_META, type OccasionGroup } from "../occasions";
import type { Occasion, Pack, Style } from "../types";
import { cs } from "./content/cs";
import { da } from "./content/da";
import { de } from "./content/de";
import { es } from "./content/es";
import { fi } from "./content/fi";
import { fr } from "./content/fr";
import { it } from "./content/it";
import { nb } from "./content/nb";
import { nl } from "./content/nl";
import { pl } from "./content/pl";
import { pt } from "./content/pt";
import { sv } from "./content/sv";
import type { Content } from "./content/types";
import { LANGS, matchLang, type Lang } from "./langs";

export const CONTENT: Record<Exclude<Lang, "en">, Content> = { de, fr, es, it, nl, pt, pl, sv, da, nb, fi, cs };

const pick = (lang: string | null | undefined): Content | null => {
  const l = matchLang(lang);
  return l && l !== "en" ? CONTENT[l] : null;
};

export const occasionLabel = (o: Occasion, lang?: string | null): string => pick(lang)?.occ[o][0] ?? OCCASION_META[o].label;

export const styleLabel = (s: Style, lang?: string | null): string => pick(lang)?.style[s][0] ?? STYLE_META[s].label;

export const styleDescription = (s: Style, lang?: string | null): string => pick(lang)?.style[s][1] ?? STYLE_META[s].description;

export function collectionText(c: Collection, lang?: string | null): { label: string; blurb: string; when: string } {
  const t = pick(lang)?.col[c];
  const m = COLLECTION_META[c];
  return t ? { label: t[0], blurb: t[1], when: t[2] } : { label: m.label, blurb: m.blurb, when: m.when };
}

const GROUP_INDEX: Record<OccasionGroup, number> = { seasonal: 0, holiday: 1, sale: 2 };
export const groupLabel = (g: OccasionGroup, lang?: string | null): string => pick(lang)?.group[GROUP_INDEX[g]] ?? OCCASION_GROUP_LABELS[g];

/**
 * Default badge and ribbon text for a new pack. Cartoon packs get an English
 * pun; puns don't translate, so other languages get the plain greeting.
 */
export function defaultCopy(o: Occasion, style: Style, lang?: string | null): { badge: string; ribbon: string } {
  const t = pick(lang)?.occ[o];
  if (t) return { badge: t[1], ribbon: t[2] };
  const m = OCCASION_META[o];
  return { badge: m.badge, ribbon: (style === "cartoon" && CARTOON_PUNS[o]) || m.ribbon };
}

/**
 * Adds default translations for `langs` to a pack's ribbon and badge text
 * when that text is still one of Glintfox's defaults (in any language).
 * Text the merchant wrote stays as it is unless they translated it
 * themselves; their own translations always win.
 */
export function withDefaultTranslations(pack: Pack, langs: readonly string[]): Pack {
  const fill = (field: "ribbon" | "badge", text: string, tr: Record<string, string> | undefined) => {
    const isDefault = LANGS.some((l) => defaultCopy(pack.occasion, pack.style, l)[field] === text);
    if (!isDefault) return tr;
    let out = tr ? { ...tr } : undefined;
    for (const tag of langs) {
      const l = matchLang(tag);
      if (!l || out?.[l]) continue;
      const v = defaultCopy(pack.occasion, pack.style, l)[field];
      if (v !== text) (out ??= {})[l] = v;
    }
    return out;
  };
  const r = pack.elements.ribbon;
  const b = pack.elements.badges;
  return {
    ...pack,
    elements: {
      ...pack.elements,
      ribbon: { ...r, tr: fill("ribbon", r.text, r.tr) },
      badges: { ...b, tr: fill("badge", b.text, b.tr) },
    },
  };
}
