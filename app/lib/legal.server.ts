import privacy from "../legal/privacy.md?raw";
import terms from "../legal/terms.md?raw";
import dpa from "../legal/dpa.md?raw";
import subprocessors from "../legal/subprocessors.md?raw";
import storage from "../legal/storage.md?raw";
import accessibility from "../legal/accessibility.md?raw";
import promotions from "../legal/promotions.md?raw";
import { renderMarkdown } from "./markdown";

/** Public legal documents, served at /legal/<id> (link these from the App Store listing). */
export const LEGAL_DOCS = {
  privacy: { title: "Privacy policy", md: privacy },
  terms: { title: "Terms of service", md: terms },
  dpa: { title: "Data processing addendum", md: dpa },
  subprocessors: { title: "Subprocessors", md: subprocessors },
  storage: { title: "Cookies and browser storage", md: storage },
  accessibility: { title: "Accessibility statement", md: accessibility },
  promotions: { title: "Fair promotions guide", md: promotions },
} as const;

export type LegalDocId = keyof typeof LEGAL_DOCS;

/**
 * Placeholders in the documents and the environment variables that fill them.
 * Fill these before publishing the app (see docs/COMPLIANCE.md).
 */
export const LEGAL_VARS = {
  COMPANY: "LEGAL_COMPANY",
  ADDRESS: "LEGAL_ADDRESS",
  EMAIL: "SUPPORT_EMAIL",
  EFFECTIVE_DATE: "LEGAL_EFFECTIVE_DATE",
  GOVERNING_LAW: "LEGAL_GOVERNING_LAW",
  COURTS: "LEGAL_COURTS",
  SCC_COUNTRY: "LEGAL_SCC_COUNTRY",
  HOSTING_PROVIDER: "LEGAL_HOSTING_PROVIDER",
  DATABASE_PROVIDER: "LEGAL_DATABASE_PROVIDER",
  HOSTING_REGION: "LEGAL_HOSTING_REGION",
  HOSTING_SAFEGUARD: "LEGAL_HOSTING_SAFEGUARD",
  LOG_RETENTION: "LEGAL_LOG_RETENTION",
  EU_REP: "LEGAL_EU_REPRESENTATIVE",
} as const;

/** Optional placeholders: empty when not set (no warning). */
const OPTIONAL = new Set(["EU_REP"]);

export function fillLegal(md: string, env: Record<string, string | undefined> = process.env): { md: string; missing: string[] } {
  const missing = new Set<string>();
  const out = md.replace(/\{\{([A-Z_]+)\}\}/g, (_, k: string) => {
    const name = LEGAL_VARS[k as keyof typeof LEGAL_VARS];
    const v = name ? env[name]?.trim() : undefined;
    if (v) return v;
    if (OPTIONAL.has(k)) return "";
    missing.add(name ?? k);
    return `[${k.replace(/_/g, " ").toLowerCase()}]`;
  });
  return { md: out, missing: [...missing] };
}

export function legalDoc(id: string, env?: Record<string, string | undefined>) {
  if (!(id in LEGAL_DOCS)) return null;
  const doc = LEGAL_DOCS[id as LegalDocId];
  const { md, missing } = fillLegal(doc.md, env);
  return { id, title: doc.title, html: renderMarkdown(md), missing };
}
