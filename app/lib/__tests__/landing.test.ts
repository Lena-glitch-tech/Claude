import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { loader, renderLanding } from "../../routes/_index/route";

const PUBLIC = join(__dirname, "../../../public");
const call = (url: string) => loader({ request: new Request(url), params: {}, context: {} } as never);

describe("landing page", () => {
  it("fills every placeholder", () => {
    const html = renderLanding("https://glintfox.example/", "https://apps.shopify.com/glintfox");
    expect(html).not.toMatch(/%[A-Z_]+%/);
    expect(html).toContain('<meta property="og:image" content="https://glintfox.example/site/img/og.png">');
    expect(html).toContain('href="https://apps.shopify.com/glintfox"');
  });

  it("escapes values put into attributes", () => {
    expect(renderLanding("https://x.example", 'https://a.example/"><script>')).not.toContain('"><script>');
  });

  it("serves the page to visitors and sends merchants to the admin", async () => {
    const res = (await call("https://glintfox.example/")) as Response;
    expect(res.headers.get("Content-Type")).toContain("text/html");
    expect(await res.text()).toContain("Your store, dressed for");
    await expect(call("https://glintfox.example/?shop=demo.myshopify.com&host=abc")).rejects.toMatchObject({ status: 302 });
  });

  it("only references files that exist", () => {
    const html = readFileSync(join(PUBLIC, "site/index.html"), "utf8") + readFileSync(join(PUBLIC, "site/site.css"), "utf8");
    const refs = [...html.matchAll(/(?:href|src)="(\/[^"#?]+\.[a-z0-9]+)"|url\((\/[^)]+)\)/g)].map((m) => m[1] ?? m[2]);
    expect(refs.length).toBeGreaterThan(8);
    for (const r of refs) expect(existsSync(join(PUBLIC, r)), r).toBe(true);
  });

  it("links to the legal pages the app serves", () => {
    const html = readFileSync(join(PUBLIC, "site/index.html"), "utf8");
    for (const doc of ["privacy", "terms", "accessibility"]) expect(html).toContain(`href="/legal/${doc}"`);
  });
  it("links its own CSS and JS with a version, so a deploy is never hidden by the year-long cache", () => {
    const html = renderLanding("https://x.example", "https://apps.shopify.com/glintfox", "abc123");
    expect(html).toContain('href="/site/site.css?v=abc123"');
    expect(html).toContain('src="/site/site.js?v=abc123"');
    expect(html).not.toMatch(/(?:src|href)="\/site\/[^"?]+\.(?:css|js)"/);
    // Fonts are preloaded under the same URL the stylesheet uses.
    expect(html).toContain('href="/site/fonts/nunito-latin-wght-normal.woff2"');
  });
});
