/**
 * Repeating promo countdowns (daily or weekly flash sales).
 *
 * The ribbon's `endsAt` is an ISO instant, optionally followed by "/1" (every
 * day) or "/7" (every week). The storefront counts down to the next end after
 * now by adding whole periods, which costs it only a few bytes. At publish the
 * instant is moved up to the next end in the shop's timezone, so the time of
 * day survives daylight-saving changes.
 */
import { utcToWall, wallToUtc } from "./schedule/tz";

export type Repeat = "none" | "daily" | "weekly";

const STEP: Record<Repeat, number> = { none: 0, daily: 1, weekly: 7 };

export function repeatOf(endsAt: string): { at: string; every: Repeat } {
  const [at, n] = endsAt.split("/");
  return { at: at ?? "", every: n === "1" ? "daily" : n === "7" ? "weekly" : "none" };
}

export const withRepeat = (at: string, every: Repeat): string => (at && STEP[every] ? `${at}/${STEP[every]}` : at);

/** The storefront's rule: the first end after `now` (null once a one-off countdown is over). */
export function nextEnd(endsAt: string, now: number): number | null {
  const { at, every } = repeatOf(endsAt);
  let end = Date.parse(at);
  if (!Number.isFinite(end)) return null;
  const step = STEP[every] * 864e5;
  if (end <= now && step) end += Math.ceil((now - end + 1) / step) * step;
  return end > now ? end : null;
}

/**
 * Publish time: a repeating countdown starts from its next end, found by
 * wall-clock time in `tz`, so "every day at 18:00" stays at 18:00 local time
 * across DST changes. One-off countdowns are returned unchanged.
 */
export function anchorRepeat(endsAt: string, tz: string, now: number): string {
  const { at, every } = repeatOf(endsAt);
  const days = STEP[every];
  const base = Date.parse(at);
  if (!days || !Number.isFinite(base) || base > now) return endsAt;
  const w = utcToWall(base, tz);
  // Jump close to now in whole periods, then step to the first end after now.
  const day0 = Date.UTC(w.y, w.mo - 1, w.d);
  const behind = Math.floor((now - base) / 864e5 / days) - 1;
  let d = day0 + Math.max(0, behind) * days * 864e5;
  const at$ = (t: number) => {
    const x = new Date(t);
    return wallToUtc({ y: x.getUTCFullYear(), mo: x.getUTCMonth() + 1, d: x.getUTCDate(), h: w.h, mi: w.mi }, tz);
  };
  while (at$(d) <= now) d += days * 864e5;
  return withRepeat(new Date(at$(d)).toISOString(), every);
}
