import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { inline, renderMarkdown } from "../markdown";
import { fillLegal, LEGAL_VARS } from "../legal.server";

const dir = join(__dirname, "../../legal");
const docs = readdirSync(dir).filter((f) => f.endsWith(".md"));

describe("markdown", () => {
  it("escapes HTML and drops unsafe links", () => {
    expect(inline("<script>x</script>")).toBe("&lt;script&gt;x&lt;/script&gt;");
    expect(inline("[x](javascript:alert)")).toBe("x");
    expect(inline("[x](javascript:alert(1))")).not.toContain("<a");
    expect(inline("[x](//evil.example)")).toBe("x");
    expect(inline("[Privacy](/legal/privacy) and **bold** `code`")).toBe('<a href="/legal/privacy">Privacy</a> and <strong>bold</strong> <code>code</code>');
  });

  it("renders headings, lists, numbered lists with continuations and tables", () => {
    const html = renderMarkdown("# T\n\nPara\nline.\n\n* a\n* b\n\n1. one\n   more\n2. two\n\n| A | B |\n|---|---|\n| 1 | 2 |\n");
    expect(html).toContain('<h1 id="t">T</h1>');
    expect(html).toContain("<p>Para line.</p>");
    expect(html).toContain("<ul><li>a</li><li>b</li></ul>");
    expect(html).toContain("<ol><li>one more</li><li>two</li></ol>");
    expect(html).toContain("<thead><tr><th>A</th><th>B</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody>");
  });
});

describe("legal documents", () => {
  it.each(docs)("%s uses only known placeholders and links to existing documents", (f) => {
    const md = readFileSync(join(dir, f), "utf8");
    for (const [, k] of md.matchAll(/\{\{([A-Z_]+)\}\}/g)) expect(Object.keys(LEGAL_VARS)).toContain(k);
    for (const [, id] of md.matchAll(/\]\(\/legal\/([a-z]+)\)/g)) expect(docs).toContain(`${id}.md`);
  });

  it("fills placeholders from the environment and reports what is missing", () => {
    const r = fillLegal("{{COMPANY}} · {{EMAIL}} · {{EU_REP}}", { LEGAL_COMPANY: "Acme Ltd" });
    expect(r.md).toBe("Acme Ltd · [email] · ");
    expect(r.missing).toEqual(["SUPPORT_EMAIL"]);
  });

  it("the storage disclosure lists every key the storefront writes", () => {
    const md = readFileSync(join(dir, "storage.md"), "utf8");
    const src = ["scene.ts", "elements/ribbon.ts", "boost.ts"].map((f) => readFileSync(join(__dirname, "../../../packages/runtime/src", f), "utf8")).join("\n");
    const pixel = readFileSync(join(__dirname, "../../../extensions/glintfox-pixel/src/index.js"), "utf8");
    const keys = [...(src + pixel).matchAll(/["`](glintfox[:_][a-z_]+)[:`"$]/g)].map((m) => m[1]);
    expect(keys.length).toBeGreaterThan(5);
    for (const k of new Set(keys)) expect(md, k).toContain(k);
  });
});
