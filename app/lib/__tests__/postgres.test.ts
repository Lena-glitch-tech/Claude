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

describe("database URL", async () => {
  const { withConnectTimeout } = await import("../db-url");
  it("gives PostgreSQL time to wake from a pause", () => {
    expect(withConnectTimeout("postgres://u:p@h:5432/db")).toBe("postgres://u:p@h:5432/db?connect_timeout=45");
    expect(withConnectTimeout("postgresql://u:p@h/db?sslmode=disable")).toBe("postgresql://u:p@h/db?sslmode=disable&connect_timeout=45");
    expect(withConnectTimeout("postgres://h/db?connect_timeout=10")).toBe("postgres://h/db?connect_timeout=10");
    expect(withConnectTimeout("file:dev.sqlite")).toBe("file:dev.sqlite");
    expect(withConnectTimeout(undefined)).toBeUndefined();
  });
});
