import type { GlintfoxConfig, Pack, ScheduleEntry } from "../types";
import { formatWall, parseWall, wallToUtc } from "./tz";

export interface Window {
  start: number;
  end: number;
}

/**
 * The window of `entry` relevant to `now`: for one-off entries the entry
 * itself; for yearly entries the occurrence (previous, current or next year)
 * that contains `now`, or else the next upcoming one.
 */
export function entryWindow(entry: ScheduleEntry, now: number): Window {
  const once = { start: wallToUtc(entry.start, entry.tz), end: wallToUtc(entry.end, entry.tz) };
  if (entry.repeat !== "yearly") return once;
  const s = parseWall(entry.start);
  const e = parseWall(entry.end);
  const span = e.y - s.y; // > 0 when the window crosses New Year
  const year = new Date(now).getUTCFullYear();
  let upcoming: Window | null = null;
  for (let y = year - 1 - span; y <= year + 1; y++) {
    const w = {
      start: wallToUtc(formatWall({ ...s, y }), entry.tz),
      end: wallToUtc(formatWall({ ...e, y: y + span }), entry.tz),
    };
    if (w.start <= now && now < w.end) return w;
    if (w.start > now && (!upcoming || w.start < upcoming.start)) upcoming = w;
  }
  return upcoming ?? once;
}

export function countryMatches(entry: ScheduleEntry, country: string): boolean {
  return entry.countries.length === 0 || entry.countries.includes((country || "").toUpperCase());
}

export function isEntryActive(entry: ScheduleEntry, now: number, country = ""): boolean {
  if (!countryMatches(entry, country)) return false;
  const w = entryWindow(entry, now);
  return w.start <= now && now < w.end;
}

/** Sort key: geo-targeted entries beat global ones, then priority, then the most recently started. */
function rank(a: { entry: ScheduleEntry; w: Window }, b: { entry: ScheduleEntry; w: Window }): number {
  const geo = Number(b.entry.countries.length > 0) - Number(a.entry.countries.length > 0);
  if (geo) return geo;
  if (b.entry.priority !== a.entry.priority) return b.entry.priority - a.entry.priority;
  return b.w.start - a.w.start;
}

export interface Resolution {
  pack: Pack;
  source: "schedule" | "manual";
  entry?: ScheduleEntry;
  /** When the current decision may change (epoch ms), for re-checking long sessions. */
  until?: number;
}

/**
 * Decides which pack (if any) a shopper should see right now.
 * An active schedule entry always beats the manually chosen pack.
 */
export function resolveActivePack(config: GlintfoxConfig, now: number, country = ""): Resolution | null {
  if (!config.enabled) return null;
  const byId = new Map(config.packs.map((p) => [p.id, p]));
  const active = config.schedule
    .filter((entry) => byId.has(entry.packId) && countryMatches(entry, country))
    .map((entry) => ({ entry, w: entryWindow(entry, now) }))
    .filter(({ w }) => w.start <= now && now < w.end)
    .sort(rank);
  if (active.length) {
    const { entry, w } = active[0];
    return { pack: byId.get(entry.packId)!, source: "schedule", entry, until: w.end };
  }
  const manual = config.activePackId ? byId.get(config.activePackId) : undefined;
  return manual ? { pack: manual, source: "manual" } : null;
}

export interface Occurrence {
  entry: ScheduleEntry;
  start: number;
  end: number;
}

/** Upcoming and current occurrences, soonest first (admin list view). */
export function upcomingOccurrences(schedule: ScheduleEntry[], now: number, limit = 50): Occurrence[] {
  return schedule
    .map((entry) => ({ entry, ...entryWindow(entry, now) }))
    .filter((o) => o.end > now)
    .sort((a, b) => a.start - b.start)
    .slice(0, limit);
}

/** Pairs of entries whose windows overlap for at least one shared country (admin warnings). */
export function findOverlaps(schedule: ScheduleEntry[], now: number): [ScheduleEntry, ScheduleEntry][] {
  const occ = upcomingOccurrences(schedule, now, schedule.length);
  const out: [ScheduleEntry, ScheduleEntry][] = [];
  for (let i = 0; i < occ.length; i++) {
    for (let j = i + 1; j < occ.length; j++) {
      const a = occ[i];
      const b = occ[j];
      if (b.start >= a.end) continue;
      const sharedGeo =
        !a.entry.countries.length || !b.entry.countries.length || a.entry.countries.some((c) => b.entry.countries.includes(c));
      if (sharedGeo && a.entry.priority === b.entry.priority && a.entry.countries.length === b.entry.countries.length) {
        out.push([a.entry, b.entry]);
      }
    }
  }
  return out;
}
