/**
 * Fly.io's Developer Postgres pauses when idle and takes up to about 30 s to
 * wake on the first connection. Prisma's default connect timeout is 5 s, so a
 * cold database would fail the first request (or the start-up migration).
 * Adds a longer `connect_timeout` to PostgreSQL URLs that don't set one.
 * scripts/migrate.mjs does the same for the start-up migration.
 */
export function withConnectTimeout(url: string | undefined, seconds = 45): string | undefined {
  if (!url || !/^postgres(ql)?:\/\//.test(url) || /[?&]connect_timeout=/.test(url)) return url;
  return `${url}${url.includes("?") ? "&" : "?"}connect_timeout=${seconds}`;
}
