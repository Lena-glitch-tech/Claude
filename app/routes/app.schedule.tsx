import { useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useFetcher, useLoaderData } from "@remix-run/react";
import { Badge, Banner, BlockStack, Button, Card, Checkbox, ChoiceList, FormLayout, IndexTable, InlineStack, Layout, Modal, Page, Select, Tabs, Text, TextField } from "@shopify/polaris";
import {
  buildYearQueue,
  can,
  COLLECTION_META,
  COLLECTIONS,
  createPack,
  DATED_OCCASIONS,
  findOverlaps,
  parseScheduleEntry,
  STYLE_META,
  STYLES,
  upcomingOccurrences,
  type Collection,
  type Occasion,
  type ScheduleEntry,
  type Style,
} from "@festoon/core";
import { authenticate } from "../shopify.server";
import { loadShop, setTimezone, updateConfig } from "../lib/shop.server";
import { getBilling } from "../lib/billing.server";
import { getShopLocale } from "../lib/theme.server";
import { publish } from "../lib/publish.server";
import { ScheduleCalendar } from "../components/ScheduleCalendar";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const [{ config, timezone }, billing, { tz, country }] = await Promise.all([loadShop(session.shop), getBilling(admin), getShopLocale(admin)]);
  if (tz !== timezone || config.tz !== tz) {
    await setTimezone(session.shop, tz);
    await updateConfig(session.shop, (c) => {
      c.tz = tz;
    });
  }
  const now = Date.now();
  return {
    config: { ...config, tz },
    country,
    plan: billing.plan,
    upcoming: upcomingOccurrences(config.schedule, now, 100).map((o) => ({ id: o.entry.id, start: o.start, end: o.end })),
    overlaps: findOverlaps(config.schedule, now).map(([a, b]) => [a.id, b.id]),
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const billing = await getBilling(admin);
  if (!can.schedule(billing.plan)) return Response.json({ ok: false, error: "Scheduling needs the Season Pass or Pro." }, { status: 402 });
  const body = await request.json();
  let error = "";
  await updateConfig(session.shop, (c) => {
    if (body.intent === "save") {
      const ids = new Set(c.packs.map((p) => p.id));
      const entry = parseScheduleEntry(body.entry, ids, (w) => (error = w));
      if (!entry) return;
      if (entry.countries.length && !can.geo(billing.plan)) entry.countries = [];
      c.schedule = [...c.schedule.filter((e) => e.id !== entry.id), entry];
    } else if (body.intent === "delete") {
      c.schedule = c.schedule.filter((e) => e.id !== body.id);
    } else if (body.intent === "queue") {
      const style = (STYLES.includes(body.style) ? body.style : "flat") as Style;
      const picked = ((body.collections ?? []) as Collection[]).filter((k) => COLLECTIONS.includes(k));
      const occasions = [...new Set([...picked.flatMap((k) => COLLECTION_META[k].queue), ...((body.occasions ?? []) as Occasion[])])].filter((o) => DATED_OCCASIONS.includes(o));
      const code = (v: unknown) => (typeof v === "string" && /^[A-Za-z]{2}$/.test(v.trim()) ? v.trim().toUpperCase() : "");
      const country = code(body.country);
      const markets = can.geo(billing.plan) && Array.isArray(body.markets) ? body.markets.map(code).filter(Boolean) : [];
      for (const o of occasions) {
        const id = `${o}-${style}`;
        if (!c.packs.some((p) => p.id === id)) c.packs.push(createPack(o, style, id));
      }
      const queued = buildYearQueue({ now: Date.now(), tz: c.tz, occasions, country, markets, packFor: (o) => `${o}-${style}`, idPrefix: `q${Date.now().toString(36)}` });
      // Replace earlier auto-queued entries for the same occasions.
      const packs = new Set(queued.map((e) => e.packId));
      c.schedule = [...c.schedule.filter((e) => !(e.id.startsWith("q") && packs.has(e.packId))), ...queued];
    }
  });
  if (error) return Response.json({ ok: false, error });
  const result = await publish(admin, session.shop);
  return Response.json({ ok: true, violations: result.violations });
};

const TZ_OPTIONS = ["UTC", "America/New_York", "America/Chicago", "America/Denver", "America/Los_Angeles", "Europe/London", "Europe/Paris", "Europe/Berlin", "Asia/Dubai", "Asia/Kolkata", "Asia/Singapore", "Asia/Tokyo", "Australia/Sydney"];

function blankEntry(packId: string, tz: string): ScheduleEntry {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  const day = (x: Date) => `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}`;
  return { id: `e${Date.now().toString(36)}`, packId, start: `${day(d)}T00:00`, end: `${day(new Date(d.getTime() + 7 * 864e5))}T00:00`, tz, countries: [], repeat: "none", priority: 0 };
}

export default function Schedule() {
  const { config, plan, upcoming, overlaps, country } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<{ ok: boolean; error?: string; violations?: string[] }>();
  const [tab, setTab] = useState(0);
  const [editing, setEditing] = useState<ScheduleEntry | null>(null);
  const [queueOpen, setQueueOpen] = useState(false);
  const [queueStyle, setQueueStyle] = useState<Style>(plan === "free" ? "flat" : "classic");
  const [queueCollections, setQueueCollections] = useState<string[]>(["winter-holidays", "valentines", "spring-easter", "mothers-day", "fathers-day", "summer", "halloween-autumn", "sale"]);
  const [queueCountry, setQueueCountry] = useState(country);
  const [queueMarkets, setQueueMarkets] = useState("");
  const allowed = can.schedule(plan);
  const packName = (id: string) => config.packs.find((p) => p.id === id)?.name ?? id;
  const entryById = new Map(config.schedule.map((e) => [e.id, e]));
  const submit = (body: object) => fetcher.submit(body as never, { method: "post", encType: "application/json" });
  const fmt = (t: number) => new Date(t).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short", timeZone: config.tz });

  return (
    <Page
      title="Schedule"
      subtitle={`Times are in your store's timezone (${config.tz}) unless an entry says otherwise.`}
      backAction={{ url: "/app" }}
      primaryAction={{ content: "Add entry", disabled: !allowed || !config.packs.length, onAction: () => setEditing(blankEntry(config.packs[0]?.id ?? "", config.tz)) }}
      secondaryActions={[{ content: "Queue my year", disabled: !allowed, onAction: () => setQueueOpen(true) }]}
    >
      <Layout>
        {!allowed && (
          <Layout.Section>
            <Banner tone="info" title="Set-and-forget scheduling" action={{ content: "See plans", url: "/app/billing" }}>
              Queue Halloween → Black Friday → Christmas → New Year once and Festoon switches packs on time, in your timezone. Available with the Season Pass or Pro.
            </Banner>
          </Layout.Section>
        )}
        {fetcher.data?.error && (
          <Layout.Section>
            <Banner tone="critical">{fetcher.data.error}</Banner>
          </Layout.Section>
        )}
        {overlaps.length > 0 && (
          <Layout.Section>
            <Banner tone="warning" title="Some entries overlap with the same priority">
              The one that started most recently wins. Raise the priority of the entry that should take over.
              <ul>{overlaps.slice(0, 5).map(([a, b]) => <li key={a + b}>{packName(entryById.get(a)?.packId ?? a)} and {packName(entryById.get(b)?.packId ?? b)}</li>)}</ul>
            </Banner>
          </Layout.Section>
        )}
        <Layout.Section>
          <Card>
            <Tabs tabs={[{ id: "cal", content: "Calendar" }, { id: "list", content: `List (${config.schedule.length})` }]} selected={tab} onSelect={setTab}>
              <div style={{ paddingTop: 12 }}>
                {tab === 0 ? (
                  <ScheduleCalendar entries={config.schedule} packs={config.packs} tz={config.tz} onSelect={(e) => allowed && setEditing(e)} />
                ) : (
                  <IndexTable
                    resourceName={{ singular: "entry", plural: "entries" }}
                    itemCount={upcoming.length}
                    selectable={false}
                    headings={[{ title: "Pack" }, { title: "Starts" }, { title: "Ends" }, { title: "Where" }, { title: "Priority" }, { title: "" }]}
                    emptyState={<Text as="p" tone="subdued">Nothing upcoming.</Text>}
                  >
                    {upcoming.map((o, i) => {
                      const e = entryById.get(o.id)!;
                      return (
                        <IndexTable.Row id={o.id} key={o.id} position={i}>
                          <IndexTable.Cell>
                            <InlineStack gap="100">
                              <Text as="span" fontWeight="semibold">{packName(e.packId)}</Text>
                              {e.repeat === "yearly" && <Badge>Yearly</Badge>}
                            </InlineStack>
                          </IndexTable.Cell>
                          <IndexTable.Cell>{e.tz === "local" ? `${e.start.replace("T", " ")} (shopper's time)` : fmt(o.start)}</IndexTable.Cell>
                          <IndexTable.Cell>{e.tz === "local" ? e.end.replace("T", " ") : fmt(o.end)}</IndexTable.Cell>
                          <IndexTable.Cell>{e.countries.length ? e.countries.join(", ") : "Everywhere"}</IndexTable.Cell>
                          <IndexTable.Cell>{e.priority}</IndexTable.Cell>
                          <IndexTable.Cell>
                            <InlineStack gap="200">
                              <Button variant="plain" onClick={() => setEditing(e)} disabled={!allowed}>Edit</Button>
                              <Button variant="plain" tone="critical" onClick={() => submit({ intent: "delete", id: e.id })} disabled={!allowed}>Remove</Button>
                            </InlineStack>
                          </IndexTable.Cell>
                        </IndexTable.Row>
                      );
                    })}
                  </IndexTable>
                )}
              </div>
            </Tabs>
          </Card>
        </Layout.Section>
      </Layout>

      {editing && (
        <Modal
          open
          onClose={() => setEditing(null)}
          title="Schedule entry"
          primaryAction={{ content: "Save", loading: fetcher.state !== "idle", onAction: () => { submit({ intent: "save", entry: editing }); setEditing(null); } }}
          secondaryActions={[{ content: "Cancel", onAction: () => setEditing(null) }]}
        >
          <Modal.Section>
            <FormLayout>
              <Select label="Pack" options={config.packs.map((p) => ({ label: p.name, value: p.id }))} value={editing.packId} onChange={(v) => setEditing({ ...editing, packId: v })} />
              <FormLayout.Group>
                <TextField label="Starts" type="datetime-local" value={editing.start} onChange={(v) => setEditing({ ...editing, start: v.slice(0, 16) })} autoComplete="off" />
                <TextField label="Ends" type="datetime-local" value={editing.end} onChange={(v) => setEditing({ ...editing, end: v.slice(0, 16) })} autoComplete="off" error={editing.end <= editing.start ? "Must be after the start" : undefined} />
              </FormLayout.Group>
              <Select
                label="Timezone"
                options={[{ label: `Store timezone (${config.tz})`, value: config.tz }, { label: "Each shopper's own time (great for New Year)", value: "local" }, ...TZ_OPTIONS.filter((t) => t !== config.tz).map((t) => ({ label: t, value: t }))]}
                value={editing.tz}
                onChange={(v) => setEditing({ ...editing, tz: v })}
              />
              <TextField
                label="Only in these countries"
                value={editing.countries.join(", ")}
                onChange={(v) => setEditing({ ...editing, countries: v.split(/[\s,]+/).filter(Boolean).map((c) => c.toUpperCase()) })}
                autoComplete="off"
                placeholder="e.g. IN, GB"
                helpText={can.geo(plan) ? "Two-letter country codes. Leave empty to show everywhere. Shoppers in these countries see this pack instead of global ones." : "Geo-targeting needs Pro."}
                disabled={!can.geo(plan)}
              />
              <FormLayout.Group>
                <Checkbox label="Repeat every year" checked={editing.repeat === "yearly"} onChange={(v) => setEditing({ ...editing, repeat: v ? "yearly" : "none" })} helpText="Fixed-date occasions only — Easter, Diwali and Lunar New Year move each year." />
                <TextField label="Priority" type="number" value={String(editing.priority)} onChange={(v) => setEditing({ ...editing, priority: Number(v) || 0 })} autoComplete="off" helpText="Higher wins when entries overlap." />
              </FormLayout.Group>
            </FormLayout>
          </Modal.Section>
        </Modal>
      )}

      {queueOpen && (
        <Modal
          open
          onClose={() => setQueueOpen(false)}
          title="Queue the next 12 months"
          primaryAction={{
            content: `Queue ${queueCollections.length} collection${queueCollections.length === 1 ? "" : "s"}`,
            disabled: !queueCollections.length,
            onAction: () => {
              submit({ intent: "queue", style: queueStyle, collections: queueCollections, country: queueCountry, markets: queueMarkets.split(/[\s,]+/).filter(Boolean) });
              setQueueOpen(false);
            },
          }}
          secondaryActions={[{ content: "Cancel", onAction: () => setQueueOpen(false) }]}
        >
          <Modal.Section>
            <BlockStack gap="400">
              <Select label="Style for all packs" options={STYLES.map((s) => ({ label: `${STYLE_META[s].label}${can.useStyle(plan, s) ? "" : " (paid)"}`, value: s, disabled: !can.useStyle(plan, s) }))} value={queueStyle} onChange={(v) => setQueueStyle(v as Style)} helpText={STYLE_META[queueStyle].description} />
              <ChoiceList
                allowMultiple
                title="Collections"
                choices={COLLECTIONS.filter((k) => COLLECTION_META[k].queue.some((o) => DATED_OCCASIONS.includes(o))).map((k) => ({ label: COLLECTION_META[k].label, value: k, helpText: COLLECTION_META[k].when }))}
                selected={queueCollections}
                onChange={setQueueCollections}
              />
              <TextField
                label="Your main country"
                value={queueCountry}
                onChange={(v) => setQueueCountry(v.toUpperCase().slice(0, 2))}
                autoComplete="off"
                placeholder="e.g. US"
                helpText={`Mother's Day and Father's Day fall on different dates around the world: this picks the local date (e.g. GB: Mother's Day in March; ES and IT: Father's Day on March 19).`}
              />
              <TextField
                label="Also date these markets separately"
                value={queueMarkets}
                onChange={setQueueMarkets}
                autoComplete="off"
                placeholder="e.g. GB, ES, DE"
                disabled={!can.geo(plan)}
                helpText={can.geo(plan) ? "Each country then gets Mother's Day and Father's Day on its own date, shown only to shoppers there. Other countries see none." : "Per-country dates need Pro (geo-targeting)."}
              />
              <Text as="p" tone="subdued">Holidays interrupt seasons (Easter over Spring, the 4th of July over Summer) and sales interrupt everything. The Red, White &amp; Blue collection is queued around all five US holidays. Islamic, Hindu and Jewish holiday dates come from tables and can be a day off for your region.</Text>
            </BlockStack>
          </Modal.Section>
        </Modal>
      )}
    </Page>
  );
}
