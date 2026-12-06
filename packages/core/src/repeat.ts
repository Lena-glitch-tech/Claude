/**
 * Repeating promo countdowns (daily or weekly flash sales).
 *
 * The ribbon's `endsAt` is an ISO instant, optionally followed by "/1" (every
 * day) or "/7" (every week). At publish the instant is moved up to the next end
 * and the shop's timezone is appended ("…/1/Europe/Berlin"). The storefront
 * counts down to the next end after now by adding whole periods, corrected by
 * the change in the shop's UTC offset, so "every day at 18:00" stays at 18:00
 * local time across daylight-saving changes without a republish.
 */
import { tzOffset, utcToWall, wallToUtc } from "./schedule/tz";

export type Repeat = "none" | "daily" | "weekly";

const STEP: Record<Repeat, number> = { none: 0, daily: 1, weekly: 7 };

export function repeatOf(endsAt: string): { at: string; every: Repeat; tz: string } {
  const [at, n, ...tz] = endsAt.split("/");
  return { at: at ?? "", every: n === "1" ? "daily" : n === "7" ? "weekly" : "none", tz: tz.join("/") };
}

/** UTC offset of `tz` at `t`, 0 for no or an unknown timezone. */
function offset(t: number, tz: string): number {
  try {
    return tz ? tzOffset(t, tz) : 0;
  } catch {
    return 0;
  }
}

export const withRepeat = (at: string, every: Repeat): string => (at && STEP[every] ? `${at}/${STEP[every]}` : at);

/** The storefront's rule: the first end after `now` (null once a one-off countdown is over). */
export function nextEnd(endsAt: string, now: number): number | null {
  const { at, every, tz } = repeatOf(endsAt);
  const base = Date.parse(at);
  if (!Number.isFinite(base)) return null;
  const step = STEP[every] * 864e5;
  if (base > now || !step) return base > now ? base : null;
  // Whole periods after the anchor, keeping its local time of day in the shop's timezone.
  const at$ = (k: number) => base + k * step + offset(base, tz) - offset(base + k * step, tz);
  let k = Math.ceil((now - base + 1) / step);
  while (at$(k) <= now) k++;
  return at$(k);
}

/**
 * Publish time: a repeating countdown starts from its next end, found by
 * wall-clock time in `tz`, and carries `tz` for the storefront (see nextEnd).
 * One-off countdowns are returned unchanged.
 */
export function anchorRepeat(endsAt: string, tz: string, now: number): string {
  const { at, every } = repeatOf(endsAt);
  const days = STEP[every];
  const base = Date.parse(at);
  if (!days || !Number.isFinite(base)) return endsAt;
  const zone = tz && tz !== "UTC" ? `/${tz}` : "";
  if (base > now) return withRepeat(at, every) + zone;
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
  return withRepeat(new Date(at$(d)).toISOString(), every) + zone;
}
