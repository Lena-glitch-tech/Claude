import type { Boosters } from "@glintfox/core";
import { gql, type AdminGraphql } from "./admin.server";

const QUERY = `#graphql
  query GlintfoxAdventProducts($q: String!, $n: Int!) {
    products(first: $n, query: $q) {
      nodes { handle title status featuredMedia { preview { image { url(transform: { maxWidth: 240, maxHeight: 240 }) } } } }
    }
  }`;

interface Node {
  handle: string;
  title: string;
  status: string;
  featuredMedia: { preview?: { image?: { url: string } | null } | null } | null;
}

/**
 * Advent doors name products by handle; the storefront shows each one's title
 * and picture. They are looked up at publish, so shoppers' pages need no
 * extra request. A product that is gone or not active shows nothing.
 */
export async function resolveAdventProducts(admin: AdminGraphql, advent: Boosters["advent"]): Promise<Boosters["advent"]> {
  const handles = [...new Set(advent.doors.map((d) => d.product).filter(Boolean))];
  if (!advent.on || !handles.length) return advent;
  const q = handles.map((h) => `handle:${h}`).join(" OR ");
  const data = await gql<{ products: { nodes: Node[] } }>(admin, QUERY, { q, n: handles.length });
  const found = new Map(data.products.nodes.filter((n) => n.status === "ACTIVE").map((n) => [n.handle, n]));
  return {
    ...advent,
    doors: advent.doors.map((d) => {
      const { p: _old, ...door } = d;
      const n = d.product ? found.get(d.product) : undefined;
      return n ? { ...door, p: { t: n.title.slice(0, 120), i: n.featuredMedia?.preview?.image?.url ?? "" } } : door;
    }),
  };
}
