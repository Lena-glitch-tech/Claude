import { isEmbedEnabled, suggestPalette, type PaletteSuggestion } from "@festoon/core";
import { gql, type AdminGraphql } from "./admin.server";

const THEME_QUERY = `#graphql
  query FestoonTheme {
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
    console.warn("[festoon] theme lookup failed", e);
    return { id: null, name: null, embedEnabled: false, palette: null };
  }
}

export async function getShopTimezone(admin: AdminGraphql): Promise<string> {
  try {
    const data = await gql<{ shop: { ianaTimezone: string } }>(admin, `#graphql
      query FestoonShopTz { shop { ianaTimezone } }`);
    return data.shop.ianaTimezone || "UTC";
  } catch {
    return "UTC";
  }
}
