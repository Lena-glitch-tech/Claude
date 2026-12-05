import { useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useFetcher, useLoaderData } from "@remix-run/react";
import { Badge, Banner, BlockStack, Button, Card, Checkbox, ChoiceList, FormLayout, IndexTable, InlineStack, Layout, Modal, Page, Select, Tabs, Text, TextField, EmptyState } from "@shopify/polaris";
import { MASCOT_SRC } from "../components/Brand";
import {
  buildYearQueue,
  can,
  COLLECTION_META,
  COLLECTIONS,
  createPack,
  DATED_OCCASIONS,
  findOverlaps,
  parseScheduleEntry,
  STYLES,
  upcomingOccurrences,
  type PlanIssue,
  type Collection,
  type Occasion,
  type ScheduleEntry,
  type Style,
} from "@glintfox/core";
import { authenticate } from "../shopify.server";
import { loadShop, setTimezone, updateConfig } from "../lib/shop.server";
import { getBilling } from "../lib/billing.server";
import { getShopLocale } from "../lib/theme.server";
import { publish } from "../lib/publish.server";
import { ScheduleCalendar } from "../components/ScheduleCalendar";
import { UpgradeBanner } from "../components/PlanGate";
import { useI18n } from "../i18n";
import { langOf } from "../i18n/lang.server";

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
  if (!can.schedule(billing.plan)) return Response.json({ ok: false, error: "needsPlan" }, { status: 402 });
  const lang = await langOf(request, session.shop);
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
        if (!c.packs.some((p) => p.id === id)) c.packs.push(createPack(o, style, id, lang));
      }
      const queued = buildYearQueue({ now: Date.now(), tz: c.tz, occasions, country, markets, packFor: (o) => `${o}-${style}`, idPrefix: `q${Date.now().toString(36)}` });
      // Replace earlier auto-queued entries for the same occasions.
      const packs = new Set(queued.map((e) => e.packId));
      c.schedule = [...c.schedule.filter((e) => !(e.id.startsWith("q") && packs.has(e.packId))), ...queued];
    }
  });
  if (error) return Response.json({ ok: false, error });
  const result = await publish(admin, session.shop);
  return Response.json({ ok: true, issues: result.issues });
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
  const fetcher = useFetcher<{ ok: boolean; error?: string; issues?: PlanIssue[] }>();
  const { t, style: styleName, styleDesc, col, dateTime } = useI18n();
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
  const fmt = (ms: number) => dateTime(ms, { dateStyle: "medium", timeStyle: "short", timeZone: config.tz });

  return (
    <Page
      title={t("schedule.title")}
      subtitle={t("schedule.subtitle", { tz: config.tz })}
      backAction={{ url: "/app" }}
      primaryAction={{ content: t("schedule.add"), disabled: !allowed || !config.packs.length, onAction: () => setEditing(blankEntry(config.packs[0]?.id ?? "", config.tz)) }}
      secondaryActions={[{ content: t("schedule.queue"), disabled: !allowed, onAction: () => setQueueOpen(true) }]}
    >
      <Layout>
        {!allowed && (
          <Layout.Section>
            <Banner tone="info" title={t("schedule.lockedTitle")} action={{ content: t("common.seePlans"), url: "/app/billing" }}>
              {t("schedule.lockedBody")}
            </Banner>
          </Layout.Section>
        )}
        {fetcher.data?.error && (
          <Layout.Section>
            <Banner tone="critical">{fetcher.data.error === "needsPlan" ? t("schedule.needsPlan") : fetcher.data.error}</Banner>
          </Layout.Section>
        )}
        {fetcher.data?.issues?.length ? (
          <Layout.Section>
            <UpgradeBanner issues={fetcher.data.issues} />
          </Layout.Section>
        ) : null}
        {overlaps.length > 0 && (
          <Layout.Section>
            <Banner tone="warning" title={t("schedule.overlapTitle")}>
              {t("schedule.overlapBody")}
              <ul>{overlaps.slice(0, 5).map(([a, b]) => <li key={a + b}>{t("schedule.overlapPair", { a: packName(entryById.get(a)?.packId ?? a), b: packName(entryById.get(b)?.packId ?? b) })}</li>)}</ul>
            </Banner>
          </Layout.Section>
        )}
        <Layout.Section>
          <Card>
            <Tabs tabs={[{ id: "cal", content: t("schedule.calendar") }, { id: "list", content: t("schedule.list", { count: config.schedule.length }) }]} selected={tab} onSelect={setTab}>
              <div style={{ paddingTop: 12 }}>
                {tab === 0 ? (
                  <ScheduleCalendar entries={config.schedule} packs={config.packs} tz={config.tz} onSelect={(e) => allowed && setEditing(e)} />
                ) : (
                  <IndexTable
                    resourceName={{ singular: t("schedule.entry"), plural: t("schedule.entries") }}
                    itemCount={upcoming.length}
                    selectable={false}
                    headings={[{ title: t("schedule.colPack") }, { title: t("schedule.colStarts") }, { title: t("schedule.colEnds") }, { title: t("schedule.colWhere") }, { title: t("schedule.colPriority") }, { title: "" }]}
                    emptyState={<EmptyState image={MASCOT_SRC} heading={t("schedule.nothing")} />}
                  >
                    {upcoming.map((o, i) => {
                      const e = entryById.get(o.id)!;
                      return (
                        <IndexTable.Row id={o.id} key={o.id} position={i}>
                          <IndexTable.Cell>
                            <InlineStack gap="100">
                              <Text as="span" fontWeight="semibold">{packName(e.packId)}</Text>
                              {e.repeat === "yearly" && <Badge>{t("schedule.yearly")}</Badge>}
                            </InlineStack>
                          </IndexTable.Cell>
                          <IndexTable.Cell>{e.tz === "local" ? t("schedule.shopperTime", { time: e.start.replace("T", " ") }) : fmt(o.start)}</IndexTable.Cell>
                          <IndexTable.Cell>{e.tz === "local" ? e.end.replace("T", " ") : fmt(o.end)}</IndexTable.Cell>
                          <IndexTable.Cell>{e.countries.length ? e.countries.join(", ") : t("schedule.everywhere")}</IndexTable.Cell>
                          <IndexTable.Cell>{e.priority}</IndexTable.Cell>
                          <IndexTable.Cell>
                            <InlineStack gap="200">
                              <Button variant="plain" onClick={() => setEditing(e)} disabled={!allowed}>{t("common.edit")}</Button>
                              <Button variant="plain" tone="critical" onClick={() => submit({ intent: "delete", id: e.id })} disabled={!allowed}>{t("common.remove")}</Button>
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
          title={t("schedule.entryTitle")}
          primaryAction={{ content: t("common.save"), loading: fetcher.state !== "idle", onAction: () => { submit({ intent: "save", entry: editing }); setEditing(null); } }}
          secondaryActions={[{ content: t("common.cancel"), onAction: () => setEditing(null) }]}
        >
          <Modal.Section>
            <FormLayout>
              <Select label={t("schedule.colPack")} options={config.packs.map((p) => ({ label: p.name, value: p.id }))} value={editing.packId} onChange={(v) => setEditing({ ...editing, packId: v })} />
              <FormLayout.Group>
                <TextField label={t("schedule.colStarts")} type="datetime-local" value={editing.start} onChange={(v) => setEditing({ ...editing, start: v.slice(0, 16) })} autoComplete="off" />
                <TextField label={t("schedule.colEnds")} type="datetime-local" value={editing.end} onChange={(v) => setEditing({ ...editing, end: v.slice(0, 16) })} autoComplete="off" error={editing.end <= editing.start ? t("schedule.endAfterStart") : undefined} />
              </FormLayout.Group>
              <Select
                label={t("schedule.timezone")}
                options={[{ label: t("schedule.storeTz", { tz: config.tz }), value: config.tz }, { label: t("schedule.localTz"), value: "local" }, ...TZ_OPTIONS.filter((t) => t !== config.tz).map((t) => ({ label: t, value: t }))]}
                value={editing.tz}
                onChange={(v) => setEditing({ ...editing, tz: v })}
              />
              <TextField
                label={t("schedule.countries")}
                value={editing.countries.join(", ")}
                onChange={(v) => setEditing({ ...editing, countries: v.split(/[\s,]+/).filter(Boolean).map((c) => c.toUpperCase()) })}
                autoComplete="off"
                placeholder={t("schedule.countriesPlaceholder")}
                helpText={can.geo(plan) ? t("schedule.countriesHelp") : t("schedule.geoNeedsPro")}
                disabled={!can.geo(plan)}
              />
              <FormLayout.Group>
                <Checkbox label={t("schedule.repeat")} checked={editing.repeat === "yearly"} onChange={(v) => setEditing({ ...editing, repeat: v ? "yearly" : "none" })} helpText={t("schedule.repeatHelp")} />
                <TextField label={t("schedule.colPriority")} type="number" value={String(editing.priority)} onChange={(v) => setEditing({ ...editing, priority: Number(v) || 0 })} autoComplete="off" helpText={t("schedule.priorityHelp")} />
              </FormLayout.Group>
            </FormLayout>
          </Modal.Section>
        </Modal>
      )}

      {queueOpen && (
        <Modal
          open
          onClose={() => setQueueOpen(false)}
          title={t("schedule.queueTitle")}
          primaryAction={{
            content: queueCollections.length === 1 ? t("schedule.queueOne") : t("schedule.queueMany", { count: queueCollections.length }),
            disabled: !queueCollections.length,
            onAction: () => {
              submit({ intent: "queue", style: queueStyle, collections: queueCollections, country: queueCountry, markets: queueMarkets.split(/[\s,]+/).filter(Boolean) });
              setQueueOpen(false);
            },
          }}
          secondaryActions={[{ content: t("common.cancel"), onAction: () => setQueueOpen(false) }]}
        >
          <Modal.Section>
            <BlockStack gap="400">
              <Select label={t("schedule.queueStyle")} options={STYLES.map((s) => ({ label: can.useStyle(plan, s) ? styleName(s) : t("common.paidSuffix", { label: styleName(s) }), value: s, disabled: !can.useStyle(plan, s) }))} value={queueStyle} onChange={(v) => setQueueStyle(v as Style)} helpText={styleDesc(queueStyle)} />
              <ChoiceList
                allowMultiple
                title={t("schedule.collections")}
                choices={COLLECTIONS.filter((k) => COLLECTION_META[k].queue.some((o) => DATED_OCCASIONS.includes(o))).map((k) => ({ label: col(k).label, value: k, helpText: col(k).when }))}
                selected={queueCollections}
                onChange={setQueueCollections}
              />
              <TextField
                label={t("schedule.country")}
                value={queueCountry}
                onChange={(v) => setQueueCountry(v.toUpperCase().slice(0, 2))}
                autoComplete="off"
                placeholder={t("schedule.countryPlaceholder")}
                helpText={t("schedule.countryHelp")}
              />
              <TextField
                label={t("schedule.markets")}
                value={queueMarkets}
                onChange={setQueueMarkets}
                autoComplete="off"
                placeholder={t("schedule.marketsPlaceholder")}
                disabled={!can.geo(plan)}
                helpText={can.geo(plan) ? t("schedule.marketsHelp") : t("schedule.marketsNeedPro")}
              />
              <Text as="p" tone="subdued">{t("schedule.queueNote")}</Text>
            </BlockStack>
          </Modal.Section>
        </Modal>
      )}
    </Page>
  );
}
