import { isEmbedEnabled, suggestPalette, type PaletteSuggestion } from "@glintfox/core";
import { gql, type AdminGraphql } from "./admin.server";

const THEME_QUERY = `#graphql
  query GlintfoxTheme {
    themes(first: 1, roles: [MAIN]) {
      nodes {
        id
        name
        files(filenames: ["config/settings_data.json"], first: 1) {
          nodes { body { ... on OnlineStoreThemeFileBodyText { content } } }
        }
      }
    }
  }`;

interface ThemeQuery {
  themes: { nodes: { id: string; name: string; files: { nodes: { body: { content?: string } }[] } }[] };
}

export interface ThemeInfo {
  id: string | null;
  name: string | null;
  embedEnabled: boolean;
  palette: PaletteSuggestion | null;
}

/** Reads the live theme's settings; never throws (the dashboard must load even if this fails). */
export async function getThemeInfo(admin: AdminGraphql): Promise<ThemeInfo> {
  try {
    const data = await gql<ThemeQuery>(admin, THEME_QUERY);
    const theme = data.themes.nodes[0];
    const content = theme?.files.nodes[0]?.body.content ?? "";
    return {
      id: theme?.id ?? null,
      name: theme?.name ?? null,
      embedEnabled: content ? isEmbedEnabled(content) : false,
      palette: content ? suggestPalette(content) : null,
    };
  } catch (e) {
    console.warn("[glintfox] theme lookup failed", e);
    return { id: null, name: null, embedEnabled: false, palette: null };
  }
}

export async function getShopTimezone(admin: AdminGraphql): Promise<string> {
  return (await getShopLocale(admin)).tz;
}

/** The shop's IANA timezone, or null when it could not be read (keep the stored one then). */
export async function fetchShopTimezone(admin: AdminGraphql): Promise<string | null> {
  try {
    const data = await gql<{ shop: { ianaTimezone: string } }>(admin, `#graphql
      query GlintfoxShopTimezone { shop { ianaTimezone } }`);
    return data.shop.ianaTimezone || null;
  } catch (e) {
    console.warn("[glintfox] timezone lookup failed", e);
    return null;
  }
}

/** The shop's timezone and country (its billing address): picks local Mother's and Father's Day dates. */
export async function getShopLocale(admin: AdminGraphql): Promise<{ tz: string; country: string }> {
  try {
    const data = await gql<{ shop: { ianaTimezone: string; billingAddress?: { countryCodeV2?: string } | null } }>(admin, `#graphql
      query GlintfoxShopLocale { shop { ianaTimezone billingAddress { countryCodeV2 } } }`);
    return { tz: data.shop.ianaTimezone || "UTC", country: data.shop.billingAddress?.countryCodeV2 ?? "" };
  } catch {
    return { tz: "UTC", country: "" };
  }
}

/**
 * The store's published languages ("de", "fr", "pt-BR"), primary first.
 * Empty when the read_locales scope hasn't been granted yet.
 */
export async function getShopLanguages(admin: AdminGraphql): Promise<string[]> {
  try {
    const data = await gql<{ shopLocales: { locale: string; primary: boolean; published: boolean }[] }>(admin, `#graphql
      query GlintfoxShopLocales { shopLocales { locale primary published } }`);
    return data.shopLocales
      .filter((l) => l.published || l.primary)
      .sort((a, b) => Number(b.primary) - Number(a.primary))
      .map((l) => l.locale);
  } catch (e) {
    console.warn("[glintfox] shopLocales unavailable", e);
    return [];
  }
}
