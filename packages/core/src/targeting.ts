import type { Devices, PageContext, PageType, Targeting } from "./types";

/** Maps Shopify `template.name` to a page type. */
export function pageTypeOf(template: string): PageType {
  const t = (template || "").split(".")[0];
  switch (t) {
    case "index":
      return "home";
    case "product":
      return "product";
    case "collection":
    case "list-collections":
      return "collection";
    case "cart":
      return "cart";
    case "page":
      return "page";
    case "blog":
    case "article":
      return "blog";
    case "search":
      return "search";
    default:
      return "other";
  }
}

const reCache = new Map<string, RegExp>();

/** `*` matches any run of characters; everything else is literal. Trailing slashes are ignored. */
export function pathMatches(pattern: string, path: string): boolean {
  let re = reCache.get(pattern);
  if (!re) {
    const body = pattern
      .replace(/\/+$/, "")
      .split("*")
      .map((s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&"))
      .join(".*");
    re = new RegExp("^" + (body || "") + "/?$", "i");
    reCache.set(pattern, re);
  }
  const clean = path.split(/[?#]/)[0];
  if (re.test(clean)) return true;
  // Also try without a locale prefix such as /fr or /en-ca.
  const m = /^\/[a-z]{2}(?:-[a-z]{2})?(\/.*|$)/i.exec(clean);
  return !!m && re.test(m[1] || "/");
}

export function matchesPage(t: Targeting, ctx: Pick<PageContext, "template" | "path">): boolean {
  if (t.exclude.some((p) => pathMatches(p, ctx.path))) return false;
  if (t.include.some((p) => pathMatches(p, ctx.path))) return true;
  return t.pages.includes("all") || t.pages.includes(pageTypeOf(ctx.template));
}

export const onDevice = (d: Devices, mobile: boolean): boolean => (mobile ? d.mobile : d.desktop);
