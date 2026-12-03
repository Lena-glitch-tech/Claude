import { describe, expect, it } from "vitest";
import { matchesPage, onDevice, pageTypeOf, pathMatches } from "../src";

describe("targeting", () => {
  it("maps templates to page types, including alternate templates", () => {
    expect(pageTypeOf("index")).toBe("home");
    expect(pageTypeOf("product.gift-card-alt")).toBe("product");
    expect(pageTypeOf("list-collections")).toBe("collection");
    expect(pageTypeOf("article")).toBe("blog");
    expect(pageTypeOf("customers/account")).toBe("other");
  });

  it("matches path globs, trailing slashes and locale prefixes", () => {
    expect(pathMatches("/collections/sale*", "/collections/sale-winter")).toBe(true);
    expect(pathMatches("/pages/about", "/pages/about/")).toBe(true);
    expect(pathMatches("/pages/about", "/fr/pages/about")).toBe(true);
    expect(pathMatches("/pages/about", "/en-ca/pages/about?x=1")).toBe(true);
    expect(pathMatches("/pages/about", "/pages/about-us")).toBe(false);
    expect(pathMatches("/products/a.b", "/products/aXb")).toBe(false);
  });

  it("combines page types, includes and excludes", () => {
    const t = { pages: ["home" as const], include: ["/collections/holiday*"], exclude: ["/pages/contact"] };
    expect(matchesPage(t, { template: "index", path: "/" })).toBe(true);
    expect(matchesPage(t, { template: "product", path: "/products/x" })).toBe(false);
    expect(matchesPage(t, { template: "collection", path: "/collections/holiday-gifts" })).toBe(true);
    expect(matchesPage({ pages: ["all"], include: [], exclude: ["/pages/contact"] }, { template: "page", path: "/pages/contact" })).toBe(false);
    expect(matchesPage({ pages: [], include: [], exclude: [] }, { template: "index", path: "/" })).toBe(false);
  });

  it("checks devices", () => {
    expect(onDevice({ desktop: true, mobile: false }, true)).toBe(false);
    expect(onDevice({ desktop: true, mobile: false }, false)).toBe(true);
  });
});
