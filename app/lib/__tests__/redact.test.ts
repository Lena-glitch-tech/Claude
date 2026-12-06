import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/** shop/redact must erase every table that holds shop data, including ones added later. */
describe("deleteShopData", () => {
  it("deletes from every model with a shop column", () => {
    const schema = readFileSync("prisma/schema.prisma", "utf8");
    const source = readFileSync("app/lib/shop.server.ts", "utf8");
    const body = source.slice(source.indexOf("export async function deleteShopData"));
    const models = [...schema.matchAll(/^model (\w+) \{([\s\S]*?)^\}/gm)]
      .filter(([, , fields]) => /^\s+shop\s+String/m.test(fields))
      .map(([, name]) => name[0].toLowerCase() + name.slice(1));
    expect(models.length).toBeGreaterThanOrEqual(6);
    for (const m of models) expect(body, `${m} is not erased on shop/redact`).toContain(`prisma.${m}.deleteMany({ where: { shop } })`);
  });
});
