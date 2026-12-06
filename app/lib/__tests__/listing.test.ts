import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { effectCounts } from "@glintfox/core";

const ROOT = join(__dirname, "../../..");
const read = (f: string) => readFileSync(join(ROOT, f), "utf8");
const n = effectCounts();
const comma = (x: number) => x.toLocaleString("en-US");
/** "34,104" → "34,000+": a floor to the thousand. */
const plus = (x: number) => `${comma(Math.floor(x / 1000) * 1000)}+`;

describe("effect counts in the marketing copy", () => {
  it("are what the code offers", () => {
    expect(n).toMatchObject({ occasions: 29, styles: 14, effects: 12, garlands: 7, looks: 406, combinations: 34104 });
  });

  it("match the listing, README and landing page", () => {
    const listing = read("docs/LISTING.md");
    for (const s of [`**${n.looks}**`, `**${comma(n.combinations)}**`, `${n.looks} ready-made looks`, `${plus(n.combinations)} combinations`, `${n.effects} falling effects`, `${n.garlands} garland types`])
      expect(listing, s).toContain(s);
    const readme = read("README.md");
    for (const s of [`**${n.looks} ready-made looks**`, `**${comma(n.combinations)} combinations**`, `${n.effects} falling effects`]) expect(readme, s).toContain(s);
    const site = read("public/site/index.html");
    for (const s of [`${n.looks} ready-made looks`, `${n.effects} falling effects`, `${n.garlands} garland types`, `over ${comma(Math.floor(n.combinations / 1000) * 1000)} combinations`]) expect(site, s).toContain(s);
  });

  it("respect Shopify's listing field limits", () => {
    const listing = read("docs/LISTING.md");
    const field = (h: string) => listing.split(`## ${h}`)[1].split("\n\n")[1].trim();
    expect(field("App card subtitle (62 characters max)").length).toBeLessThanOrEqual(62);
    expect(field("App introduction (100 characters max)").length).toBeLessThanOrEqual(100);
    expect(field("App details (500 characters max)").length).toBeLessThanOrEqual(500);
    const features = listing.split("## Feature list")[1].split("## ")[0].split("\n").filter((l) => l.startsWith("* "));
    expect(features.length).toBeGreaterThan(3);
    for (const f of features) expect(f.slice(2).length, f).toBeLessThanOrEqual(80);
  });
});
