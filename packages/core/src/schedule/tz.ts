/**
 * Timezone math without a date library: converts merchant wall-clock times
 * ("2026-12-01T00:00" in "America/New_York") to UTC instants using Intl.
 * Works identically in Node (admin) and every evergreen browser (storefront).
 */

const fmtCache = new Map<string, Intl.DateTimeFormat>();

function formatter(tz: string): Intl.DateTimeFormat {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone: tz,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    fmtCache.set(tz, f);
  }
  return f;
}

/** Offset of `tz` from UTC at `instant`, in ms (e.g. New York in winter → -5h). */
export function tzOffset(instant: number, tz: string): number {
  if (tz === "UTC") return 0;
  const parts: Record<string, number> = {};
  for (const p of formatter(tz).formatToParts(new Date(instant))) {
    if (p.type !== "literal") parts[p.type] = Number(p.value);
  }
  const asUtc = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour % 24, parts.minute, parts.second);
  return asUtc - Math.floor(instant / 1000) * 1000;
}

export interface Wall {
  y: number;
  mo: number;
  d: number;
  h: number;
  mi: number;
}

export function parseWall(wall: string): Wall {
  return {
    y: Number(wall.slice(0, 4)),
    mo: Number(wall.slice(5, 7)),
    d: Number(wall.slice(8, 10)),
    h: Number(wall.slice(11, 13)),
    mi: Number(wall.slice(14, 16)),
  };
}

export function formatWall(w: Wall): string {
  const p = (n: number, l = 2) => String(n).padStart(l, "0");
  return `${p(w.y, 4)}-${p(w.mo)}-${p(w.d)}T${p(w.h)}:${p(w.mi)}`;
}

/**
 * UTC epoch ms for a wall-clock time in `tz`. `tz = "local"` uses the runtime's
 * own timezone (the shopper's clock on the storefront).
 *
 * DST: an ambiguous fall-back time resolves to its first occurrence; a time
 * inside a spring-forward gap is shifted forward by the gap length (the same
 * "compatible" behaviour as Temporal and most calendars).
 */
export function wallToUtc(wall: string | Wall, tz: string): number {
  const w = typeof wall === "string" ? parseWall(wall) : wall;
  if (tz === "local") return new Date(w.y, w.mo - 1, w.d, w.h, w.mi).getTime();
  const guess = Date.UTC(w.y, w.mo - 1, w.d, w.h, w.mi);
  if (tz === "UTC") return guess;
  const offsets = [tzOffset(guess - 864e5, tz), tzOffset(guess, tz), tzOffset(guess + 864e5, tz)];
  let best = Infinity;
  for (const o of offsets) {
    const t = guess - o;
    if (t + tzOffset(t, tz) === guess && t < best) best = t;
  }
  return best !== Infinity ? best : guess - Math.min(...offsets);
}

/** Wall clock in `tz` for an instant (used by the admin calendar). */
export function utcToWall(instant: number, tz: string): Wall {
  const t = tz === "local" ? instant - new Date(instant).getTimezoneOffset() * 60000 : instant + tzOffset(instant, tz);
  const d = new Date(t);
  return { y: d.getUTCFullYear(), mo: d.getUTCMonth() + 1, d: d.getUTCDate(), h: d.getUTCHours(), mi: d.getUTCMinutes() };
}
