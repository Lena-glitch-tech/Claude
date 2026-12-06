import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
// @ts-expect-error plain ESM script without types
import { postgresSchema } from "../../../scripts/postgres-schema.mjs";

/** Production runs PostgreSQL from a schema generated from the SQLite one used in development. */
describe("production database schema", () => {
  const sqlite = readFileSync("prisma/schema.prisma", "utf8");

  it("is in step with prisma/schema.prisma (run `npm run db:postgres-schema`)", () => {
    expect(readFileSync("prisma/postgres/schema.prisma", "utf8")).toBe(postgresSchema(sqlite));
  });

  it("has a migration creating every model's table", () => {
    const dir = "prisma/postgres/migrations";
    const sql = readdirSync(dir, { withFileTypes: true })
      .filter((d) => d.isDirectory())
      .map((d) => readFileSync(`${dir}/${d.name}/migration.sql`, "utf8"))
      .join("\n");
    const models = [...sqlite.matchAll(/^model (\w+) \{/gm)].map((m) => m[1]);
    for (const m of models) expect(sql, `no table for ${m}`).toContain(`CREATE TABLE "${m}"`);
    expect(readFileSync(`${dir}/migration_lock.toml`, "utf8")).toContain('provider = "postgresql"');
  });
});
