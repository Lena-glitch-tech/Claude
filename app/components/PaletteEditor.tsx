import { BlockStack, Button, InlineStack, Text } from "@shopify/polaris";
import { contrast, normalizeHex } from "@festoon/core";

const LABELS = ["Primary", "Secondary", "Accent", "Light", "Extra"];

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
  const ribbonContrast = Math.max(contrast(palette[0], "#ffffff"), contrast(palette[0], "#111111"));
  return (
    <BlockStack gap="300">
      <InlineStack gap="300" wrap>
        {palette.map((c, i) => (
          <label key={i} style={{ display: "grid", gap: 4, justifyItems: "center", fontSize: 12 }}>
            <input type="color" value={c} onChange={(e) => set(i, e.target.value)} aria-label={`${LABELS[i] ?? `Color ${i + 1}`} color`} style={{ width: 44, height: 44, border: "1px solid #ccc", borderRadius: 8, padding: 2, background: "#fff", cursor: "pointer" }} />
            <span>{LABELS[i] ?? i + 1}</span>
            <code style={{ fontSize: 11 }}>{c}</code>
          </label>
        ))}
      </InlineStack>
      <InlineStack gap="200">
        {themePalette && themePalette.length >= 2 && (
          <Button onClick={() => onChange([...themePalette.slice(0, 4), ...palette.slice(themePalette.length, 4)].slice(0, Math.max(4, palette.length)))}>Use my theme colors</Button>
        )}
        <Button variant="plain" onClick={() => onChange([...occasionPalette])}>Reset to occasion colors</Button>
      </InlineStack>
      <Text as="p" tone="subdued" variant="bodySm">
        Ribbon and badge text automatically uses black or white, whichever reads best on the primary color
        {` (contrast ${ribbonContrast.toFixed(1)}:1${ribbonContrast >= 4.5 ? ", meets WCAG AA" : ""}).`}
      </Text>
    </BlockStack>
  );
}
