import { BlockStack, Card, Text, TextField } from "@shopify/polaris";
import { withDefaultTranslations, type Pack } from "@glintfox/core";
import { useI18n } from "../i18n";

/** "pt-BR" → "pt", "de" → "de": the key the storefront looks up first after the full tag. */
const key = (tag: string) => tag.toLowerCase().split("-")[0];

/**
 * Per-language ribbon and badge text for stores that sell in several
 * languages. Empty fields fall back to Glintfox's automatic translation (for
 * default texts) or to the main text.
 */
export function TranslationsCard({ pack, languages, onChange }: { pack: Pack; languages: string[]; onChange(p: Pack): void }) {
  const { t, lang } = useI18n();
  const { ribbon, badges } = pack.elements;
  // The primary language uses the main fields; translate into the others.
  const others = [...new Set(languages.slice(1).map(key))].filter((l) => l !== key(languages[0] ?? ""));
  if (!others.length || (!ribbon.on && !badges.on)) return null;

  const auto = withDefaultTranslations({ ...pack, elements: { ...pack.elements, ribbon: { ...ribbon, tr: undefined }, badges: { ...badges, tr: undefined } } }, others).elements;
  let names: Intl.DisplayNames | null = null;
  try {
    names = new Intl.DisplayNames([lang], { type: "language" });
  } catch {
    names = null;
  }
  // Raw names fit inside sentences ("Ribbon text in German", "Texte du ruban en allemand").
  const raw = (l: string) => names?.of(l) ?? l;
  const name = (l: string) => {
    const n = raw(l);
    return n.charAt(0).toLocaleUpperCase(lang) + n.slice(1);
  };
  const set = (field: "ribbon" | "badges", l: string, v: string) => {
    const tr = { ...(pack.elements[field].tr ?? {}) };
    if (v.trim()) tr[l] = v;
    else delete tr[l];
    onChange({ ...pack, elements: { ...pack.elements, [field]: { ...pack.elements[field], tr: Object.keys(tr).length ? tr : undefined } } });
  };

  return (
    <Card>
      <BlockStack gap="300">
        <Text as="h2" variant="headingMd">{t("tr.title")}</Text>
        <Text as="p" tone="subdued">{t("tr.body")}</Text>
        <Text as="p" tone="subdued" variant="bodySm">{t("tr.storeLanguages", { languages: languages.map((l) => name(key(l))).join(", ") })}</Text>
        {others.map((l) => (
          <BlockStack gap="200" key={l}>
            {ribbon.on && (
              <TextField
                label={t("tr.ribbon", { language: raw(l) })}
                value={ribbon.tr?.[l] ?? ""}
                onChange={(v) => set("ribbon", l, v)}
                autoComplete="off"
                maxLength={80}
                placeholder={auto.ribbon.tr?.[l] ?? ribbon.text}
                helpText={auto.ribbon.tr?.[l] && !ribbon.tr?.[l] ? t("tr.auto", { text: auto.ribbon.tr[l] }) : undefined}
              />
            )}
            {badges.on && (
              <TextField
                label={t("tr.badge", { language: raw(l) })}
                value={badges.tr?.[l] ?? ""}
                onChange={(v) => set("badges", l, v)}
                autoComplete="off"
                maxLength={40}
                placeholder={auto.badges.tr?.[l] ?? badges.text}
                helpText={auto.badges.tr?.[l] && !badges.tr?.[l] ? t("tr.auto", { text: auto.badges.tr[l] }) : undefined}
              />
            )}
          </BlockStack>
        ))}
      </BlockStack>
    </Card>
  );
}
