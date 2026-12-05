import { useMemo, useState } from "react";
import { BlockStack, Button, InlineStack, Text } from "@shopify/polaris";
import { entryWindow, wallToUtc, type Pack, type ScheduleEntry } from "@glintfox/core";
import { useI18n } from "../i18n";

/** Month grid showing which pack runs on which day, in the shop's timezone. */
export function ScheduleCalendar({ entries, packs, tz, onSelect }: { entries: ScheduleEntry[]; packs: Pack[]; tz: string; onSelect(e: ScheduleEntry): void }) {
  const today = new Date();
  const { t, date } = useI18n();
  // Monday-first short weekday names in the admin's language (Jan 5, 2026 was a Monday).
  const DAYS = Array.from({ length: 7 }, (_, i) => date(Date.UTC(2026, 0, 5 + i), { weekday: "short", timeZone: "UTC" }));
  const [month, setMonth] = useState({ y: today.getFullYear(), m: today.getMonth() });
  const packById = useMemo(() => new Map(packs.map((p) => [p.id, p])), [packs]);
  const first = new Date(Date.UTC(month.y, month.m, 1));
  const offset = (first.getUTCDay() + 6) % 7;
  const daysIn = new Date(Date.UTC(month.y, month.m + 1, 0)).getUTCDate();
  const cells = Array.from({ length: Math.ceil((offset + daysIn) / 7) * 7 }, (_, i) => i - offset + 1);
  const p = (n: number) => String(n).padStart(2, "0");

  const onDay = (d: number) => {
    const start = wallToUtc(`${month.y}-${p(month.m + 1)}-${p(d)}T00:00`, tz);
    const end = start + 864e5;
    return entries.filter((e) => {
      const w = entryWindow(e, start + 12 * 36e5);
      return w.start < end && w.end > start;
    });
  };

  const label = date(first, { month: "long", year: "numeric", timeZone: "UTC" });
  const shift = (n: number) => setMonth(({ y, m }) => ({ y: m + n < 0 ? y - 1 : m + n > 11 ? y + 1 : y, m: (m + n + 12) % 12 }));

  return (
    <BlockStack gap="300">
      <InlineStack align="space-between" blockAlign="center">
        <Button onClick={() => shift(-1)} accessibilityLabel={t("cal.prev")}>‹</Button>
        <Text as="h3" variant="headingMd">{label}</Text>
        <Button onClick={() => shift(1)} accessibilityLabel={t("cal.next")}>›</Button>
      </InlineStack>
      <div role="grid" aria-label={t("cal.gridLabel", { month: label })} style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
        {DAYS.map((d) => (
          <div key={d} role="columnheader" style={{ fontSize: 12, color: "#616161", textAlign: "center" }}>{d}</div>
        ))}
        {cells.map((d, i) => {
          const valid = d >= 1 && d <= daysIn;
          const list = valid ? onDay(d) : [];
          const isToday = valid && today.getFullYear() === month.y && today.getMonth() === month.m && today.getDate() === d;
          return (
            <div key={i} role="gridcell" aria-label={valid ? `${d}: ${list.map((e) => packById.get(e.packId)?.name).join(", ") || t("cal.nothing")}` : undefined} style={{ minHeight: 74, border: "1px solid #ebebeb", borderRadius: 6, padding: 4, background: valid ? "#fff" : "#fafafa", outline: isToday ? "2px solid #005bd3" : undefined }}>
              {valid && <div style={{ fontSize: 12, color: "#616161" }}>{d}</div>}
              {list.slice(0, 3).map((e) => {
                const pack = packById.get(e.packId);
                const color = pack?.palette[0] ?? "#888";
                return (
                  <button key={e.id} type="button" onClick={() => onSelect(e)} title={pack?.name} style={{ display: "block", width: "100%", marginTop: 2, border: 0, borderLeft: `4px solid ${color}`, background: "#f3f3f3", borderRadius: 3, fontSize: 11, textAlign: "left", padding: "1px 4px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", cursor: "pointer" }}>
                    {pack?.name ?? e.packId}
                    {e.countries.length ? ` · ${e.countries.join(",")}` : ""}
                  </button>
                );
              })}
              {list.length > 3 && <div style={{ fontSize: 11, color: "#616161" }}>{t("cal.more", { count: list.length - 3 })}</div>}
            </div>
          );
        })}
      </div>
    </BlockStack>
  );
}
