import { BlockStack, Button, InlineStack, Text } from "@shopify/polaris";
import { contrast, normalizeHex } from "@glintfox/core";

const LABELS: MsgKey[] = ["palette.primary", "palette.secondary", "palette.accent", "palette.light", "palette.extra"];

import { useI18n, type MsgKey } from "../i18n";

/** Brand palette editor: native color inputs (keyboard + screen-reader friendly). */
export function PaletteEditor({
  palette,
  onChange,
  themePalette,
  occasionPalette,
}: {
  palette: string[];
  onChange(p: string[]): void;
  themePalette?: string[] | null;
  occasionPalette: string[];
}) {
  const set = (i: number, v: string) => {
    const hex = normalizeHex(v);
    if (!hex) return;
    const next = [...palette];
    next[i] = hex;
    onChange(next);
  };
  const { t } = useI18n();
  const name = (i: number) => (LABELS[i] ? t(LABELS[i]) : String(i + 1));
  const ribbonContrast = Math.max(contrast(palette[0], "#ffffff"), contrast(palette[0], "#111111"));
  return (
    <BlockStack gap="300">
      <InlineStack gap="300" wrap>
        {palette.map((c, i) => (
          <label key={i} style={{ display: "grid", gap: 4, justifyItems: "center", fontSize: 12 }}>
            <input type="color" value={c} onChange={(e) => set(i, e.target.value)} aria-label={t("palette.colorLabel", { name: name(i) })} style={{ width: 44, height: 44, border: "1px solid #ccc", borderRadius: 8, padding: 2, background: "#fff", cursor: "pointer" }} />
            <span>{name(i)}</span>
            <code style={{ fontSize: 11 }}>{c}</code>
          </label>
        ))}
      </InlineStack>
      <InlineStack gap="200">
        {themePalette && themePalette.length >= 2 && (
          <Button onClick={() => onChange([...themePalette.slice(0, 4), ...palette.slice(themePalette.length, 4)].slice(0, Math.max(4, palette.length)))}>{t("palette.useTheme")}</Button>
        )}
        <Button variant="plain" onClick={() => onChange([...occasionPalette])}>{t("palette.reset")}</Button>
      </InlineStack>
      <Text as="p" tone="subdued" variant="bodySm">
        {t(ribbonContrast >= 4.5 ? "palette.contrastAA" : "palette.contrast", { ratio: ribbonContrast.toFixed(1) })}
      </Text>
    </BlockStack>
  );
}
