import { useState } from "react";
import { BlockStack, Box, Button, InlineStack, Link, Text } from "@shopify/polaris";
import { useI18n, type MsgKey } from "../i18n";

const DOCS: [string, MsgKey][] = [
  ["privacy", "legal.privacy"],
  ["terms", "legal.terms"],
  ["dpa", "legal.dpa"],
  ["subprocessors", "legal.subprocessors"],
  ["storage", "legal.storage"],
  ["accessibility", "legal.accessibility"],
  ["promotions", "legal.promotions"],
];

/** Links to the public /legal pages (opened in a new tab, outside the admin frame). */
export function LegalLinks({ only }: { only?: string[] }) {
  const { t } = useI18n();
  return (
    <InlineStack gap="300" wrap>
      {DOCS.filter(([id]) => !only || only.includes(id)).map(([id, k]) => (
        <Link key={id} url={`/legal/${id}`} target="_blank">{t(k)}</Link>
      ))}
    </InlineStack>
  );
}

/** Suggested paragraph for the merchant's own privacy policy, with a copy button. */
export function PolicySnippet() {
  const { t } = useI18n();
  const [copied, setCopied] = useState(false);
  const text = t("legal.snippetBody");
  return (
    <BlockStack gap="200">
      <Text as="h3" variant="headingSm">{t("legal.snippet")}</Text>
      <Text as="p" tone="subdued">{t("legal.snippetHelp")}</Text>
      <Box background="bg-surface-secondary" padding="300" borderRadius="200">
        <Text as="p">{text}</Text>
      </Box>
      <InlineStack>
        <Button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(text);
              setCopied(true);
              setTimeout(() => setCopied(false), 2000);
            } catch {
              setCopied(false);
            }
          }}
        >
          {copied ? "✓" : t("legal.copy")}
        </Button>
      </InlineStack>
    </BlockStack>
  );
}
