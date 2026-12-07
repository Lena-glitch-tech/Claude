// Start-up migration for production (PostgreSQL): `prisma migrate deploy`, with a
// connect timeout long enough for a paused Fly.io Developer database to wake, and
// a few retries in case it is still waking. Exits non-zero if it never succeeds.
import { spawnSync } from "node:child_process";

const url = process.env.DATABASE_URL ?? "";
const env = { ...process.env };
if (/^postgres(ql)?:\/\//.test(url) && !/[?&]connect_timeout=/.test(url)) {
  env.DATABASE_URL = `${url}${url.includes("?") ? "&" : "?"}connect_timeout=45`;
}

const tries = 4;
for (let i = 1; i <= tries; i++) {
  const r = spawnSync("npx", ["prisma", "migrate", "deploy", "--schema", "prisma/postgres/schema.prisma"], { env, stdio: "inherit" });
  if (r.status === 0) process.exit(0);
  if (i < tries) {
    console.warn(`[glintfox] migration attempt ${i} failed; retrying in 10 s (the database may be waking up)`);
    await new Promise((res) => setTimeout(res, 10_000));
  }
}
console.error("[glintfox] migrations failed; not starting");
process.exit(1);
