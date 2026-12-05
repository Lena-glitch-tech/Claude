import type { BadgesEl } from "@glintfox/core";
import { gql, type AdminGraphql } from "./admin.server";

const FIELDS = `nodes { handle compareAtPriceRange { maxVariantCompareAtPrice { amount } } priceRangeV2 { minVariantPrice { amount } } }`;

interface ProductNode {
  handle: string;
  compareAtPriceRange: { maxVariantCompareAtPrice: { amount: string } | null } | null;
  priceRangeV2: { minVariantPrice: { amount: string } };
}

export const MAX_BADGE_PRODUCTS = 250;

export function discountPercent(p: ProductNode): number {
  const cmp = Number(p.compareAtPriceRange?.maxVariantCompareAtPrice?.amount ?? 0);
  const price = Number(p.priceRangeV2.minVariantPrice.amount);
  return cmp > price && cmp > 0 ? Math.round(((cmp - price) / cmp) * 100) : 0;
}

/** "{discount}" in the badge text becomes "-30%" (or is dropped when not on sale). */
export function badgeText(template: string, p: ProductNode): string {
  const pct = discountPercent(p);
  if (!template.includes("{discount}")) return template;
  return pct ? template.replace("{discount}", `-${pct}%`).trim() : template.replace("{discount}", "").trim();
}

/**
 * Resolves a badge rule (manual / tag / collection / on-sale) into the
 * handle → text map the storefront reads. Runs at publish time so shoppers'
 * browsers never query product data.
 */
export async function resolveBadgeItems(admin: AdminGraphql, badges: BadgesEl): Promise<Record<string, string>> {
  const { mode, value } = badges.rule;
  let products: ProductNode[] = [];
  if (mode === "manual") {
    const handles = value.split(/[\s,]+/).filter(Boolean).slice(0, MAX_BADGE_PRODUCTS);
    if (!handles.length) return badges.items;
    const q = handles.map((h) => `handle:'${h.replace(/'/g, "")}'`).join(" OR ");
    products = (await gql<{ products: { nodes: ProductNode[] } }>(admin, `#graphql
      query GlintfoxBadgeManual($q: String!) { products(first: 250, query: $q) { ${FIELDS} } }`, { q })).products.nodes;
  } else if (mode === "tag") {
    products = (await gql<{ products: { nodes: ProductNode[] } }>(admin, `#graphql
      query GlintfoxBadgeTag($q: String!) { products(first: 250, query: $q) { ${FIELDS} } }`, { q: `tag:'${value.replace(/'/g, "")}' AND status:active` })).products.nodes;
  } else if (mode === "collection") {
    const data = await gql<{ collections: { nodes: { products: { nodes: ProductNode[] } }[] } }>(admin, `#graphql
      query GlintfoxBadgeCollection($q: String!) { collections(first: 1, query: $q) { nodes { products(first: 250) { ${FIELDS} } } } }`, { q: `handle:'${value.replace(/'/g, "")}'` });
    products = data.collections.nodes[0]?.products.nodes ?? [];
  } else {
    products = (await gql<{ products: { nodes: ProductNode[] } }>(admin, `#graphql
      query GlintfoxBadgeSale { products(first: 250, query: "status:active", sortKey: UPDATED_AT, reverse: true) { ${FIELDS} } }`)).products.nodes.filter((p) => discountPercent(p) > 0);
  }
  const template = mode === "on-sale" && !badges.text.includes("{discount}") ? "{discount}" : badges.text;
  const items: Record<string, string> = {};
  for (const p of products.slice(0, MAX_BADGE_PRODUCTS)) {
    const text = badgeText(template, p);
    if (text) items[p.handle] = text;
  }
  return items;
}
