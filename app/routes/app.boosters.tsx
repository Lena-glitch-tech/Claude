import { useEffect, useState } from "react";
import { useAppBridge } from "@shopify/app-bridge-react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useFetcher, useLoaderData } from "@remix-run/react";
import { Banner, BlockStack, Button, Card, Checkbox, Divider, InlineGrid, InlineStack, Layout, List, Page, Select, Text, TextField, Thumbnail } from "@shopify/polaris";
import { BOOST_LIMITS, can, defaultBoost, newTestId, parseBoost, type AdventDoor, type Boosters, type PlanIssue, type StatKey, type UpliftResult } from "@glintfox/core";
import { authenticate } from "../shopify.server";
import { fetchShopTimezone } from "../lib/theme.server";
import { loadShop, updateConfig } from "../lib/shop.server";
import { getBilling } from "../lib/billing.server";
import { gql } from "../lib/admin.server";
import { publish } from "../lib/publish.server";
import { upliftResults } from "../lib/uplift.server";
import { toolNumbers, type ToolNumbers } from "../lib/stats.server";
import { ImageUpload } from "../components/ImageUpload";
import { PlanBadge, UpgradeBanner } from "../components/PlanGate";
import { useI18n, type MsgKey } from "../i18n";
import { Mascot } from "../components/Brand";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const [{ config }, billing, tz, shop] = await Promise.all([
    loadShop(session.shop),
    getBilling(admin),
    fetchShopTimezone(admin),
    gql<{ shop: { currencyCode: string } }>(admin, `#graphql
      query GlintfoxCurrency { shop { currencyCode } }`).catch(() => ({ shop: { currencyCode: "USD" } })),
  ]);
  const boost = config.boost ?? defaultBoost();
  return {
    boost: { ...boost, currency: shop.shop.currencyCode || boost.currency },
    plan: billing.plan,
    results: await upliftResults(session.shop, boost.uplift.id),
    numbers: await toolNumbers(session.shop),
    tz: tz ?? config.tz,
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const billing = await getBilling(admin);
  if (!can.boosters(billing.plan)) return Response.json({ ok: false, error: "needsPlan" }, { status: 402 });
  const body = (await request.json()) as { boost: Boosters; newTest?: boolean };
  await updateConfig(session.shop, (c) => {
    const prev = c.boost ?? defaultBoost();
    const next = parseBoost(body.boost);
    // A test id is minted by the server: on first start, and on "Start a new test".
    next.uplift.id = next.uplift.on && (body.newTest || !prev.uplift.id) ? newTestId() : prev.uplift.id;
    // Resolved product details are filled at publish; keep the last ones until then.
    next.advent.doors = next.advent.doors.map((d, i) => {
      const old = prev.advent.doors[i];
      return d.product && old?.product === d.product && old.p ? { ...d, p: old.p } : d;
    });
    if (!can.uplift(billing.plan)) next.uplift.on = false;
    c.boost = next;
  });
  const result = await publish(admin, session.shop);
  return { ok: true, pixel: result.pixel, issues: result.issues as PlanIssue[] };
};

const pct = (x: number) => `${(x * 100).toFixed(1)} %`;
const signed = (x: number) => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(1)} %`;
const EMPTY_DOOR: AdventDoor = { text: "", code: "", link: "", image: "", product: "" };
/** Monday first; values are JS weekdays (0 = Sunday). */
const WEEK = [1, 2, 3, 4, 5, 6, 0];

export default function BoostersPage() {
  const data = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const { t, lang } = useI18n();
  const [b, setB] = useState<Boosters>(data.boost);
  useEffect(() => setB(data.boost), [data.boost]);
  const dirty = JSON.stringify(b) !== JSON.stringify(data.boost);
  const locked = !can.boosters(data.plan);
  const save = (newTest = false) => fetcher.submit({ boost: b, newTest } as never, { method: "post", encType: "application/json" });
  const set = <K extends keyof Boosters>(k: K, v: Partial<Boosters[K]>) => setB({ ...b, [k]: typeof v === "object" && !Array.isArray(v) ? { ...(b[k] as object), ...v } : v });
  const money = (n: number) => {
    try {
      return new Intl.NumberFormat(lang, { style: "currency", currency: b.currency }).format(n);
    } catch {
      return `${n} ${b.currency}`;
    }
  };
  const shopify = useAppBridge();
  const [openDoor, setOpenDoor] = useState<number | null>(null);
  const doors = Array.from({ length: b.advent.days }, (_, i) => ({ ...EMPTY_DOOR, ...b.advent.doors[i] }));
  const pickProduct = async (i: number) => {
    const picked = (await shopify.resourcePicker({ type: "product", action: "select", multiple: false })) as
      | { handle: string; title: string; images?: { originalSrc?: string; url?: string }[] }[]
      | undefined;
    const p = picked?.[0];
    if (p) setDoor(i, { product: p.handle, p: { t: p.title, i: p.images?.[0]?.originalSrc ?? p.images?.[0]?.url ?? "" } });
  };
  const weekday = (d: number) => new Intl.DateTimeFormat(lang, { weekday: "short", timeZone: "UTC" }).format(Date.UTC(2024, 0, 7 + d));
  const [holidays, setHolidays] = useState(b.cutoff.holidays.join(", "));
  useEffect(() => setHolidays(data.boost.cutoff.holidays.join(", ")), [data.boost.cutoff.holidays]);
  const setDoor = (i: number, v: Partial<Boosters["advent"]["doors"][number]>) =>
    set("advent", { doors: doors.map((d, j) => (j === i ? { ...d, ...v } : d)) });
  const items = b.deadlines.items;
  const setItem = (i: number, v: Partial<Boosters["deadlines"]["items"][number]>) =>
    set("deadlines", { items: items.map((d, j) => (j === i ? { ...d, ...v } : d)) });

  return (
    <Page
      title={t("boost.title")}
      subtitle={t("boost.subtitle")}
      backAction={{ url: "/app" }}
      titleMetadata={<PlanBadge plan={data.plan} />}
      primaryAction={{ content: t("common.save"), disabled: !dirty || locked, loading: fetcher.state !== "idle", onAction: () => save() }}
    >
      <Layout>
        {locked && (
          <Layout.Section>
            <Banner tone="info" action={{ content: t("common.seePlans"), url: "/app/billing" }}>
              {t("boost.needsPlan")}
            </Banner>
          </Layout.Section>
        )}
        {fetcher.data?.ok && !dirty && (
          <Layout.Section>
            {fetcher.data.pixel === "error" ? <Banner tone="warning">{t("boost.pixelError")}</Banner> : <Banner tone="success">{t("boost.saved")}</Banner>}
          </Layout.Section>
        )}
        {fetcher.data?.ok && fetcher.data.issues.length > 0 && (
          <Layout.Section>
            <UpgradeBanner issues={fetcher.data.issues} />
          </Layout.Section>
        )}

        <Layout.Section>
          <Card>
            <InlineStack gap="400" wrap={false} blockAlign="center">
              <Mascot width={104} className="gf-hide-narrow" />
              <BlockStack gap="200" inlineAlign="start">
                <Text as="h2" variant="headingMd">{t("boost.fair")}</Text>
                <List>
                  <List.Item>{t("boost.fair1")}</List.Item>
                  <List.Item>{t("boost.fair2")}</List.Item>
                  <List.Item>{t("boost.fair3")}</List.Item>
                </List>
                <Button variant="plain" url="/legal/promotions" target="_blank">{t("boost.fairLink")}</Button>
              </BlockStack>
            </InlineStack>
          </Card>
        </Layout.Section>

        <Layout.AnnotatedSection title={t("boost.freeShip")} description={t("boost.freeShipHelp")}>
          <Card>
            <BlockStack gap="300">
              <Checkbox label={t("boost.freeShipOn")} checked={b.freeShip.on} disabled={locked} onChange={(on) => set("freeShip", { on })} />
              <TextField
                label={t("boost.threshold")}
                type="number"
                min={1}
                value={String(b.freeShip.threshold)}
                suffix={b.currency}
                onChange={(v) => set("freeShip", { threshold: Number(v) || 0 })}
                helpText={`${money(b.freeShip.threshold)} · ${t("boost.thresholdHelp")}`}
                autoComplete="off"
                disabled={locked}
              />
              <Divider />
              <Text as="h3" variant="headingSm">{t("boost.gift")}</Text>
              <Text as="p" tone="subdued">{t("boost.giftHelp")}</Text>
              <InlineGrid columns={{ xs: 1, sm: 2 }} gap="300">
                <TextField
                  label={t("boost.giftFrom")}
                  type="number"
                  min={0}
                  value={b.freeShip.gift ? String(b.freeShip.gift) : ""}
                  suffix={b.currency}
                  onChange={(v) => set("freeShip", { gift: Number(v) || 0 })}
                  error={b.freeShip.gift > 0 && b.freeShip.gift <= b.freeShip.threshold ? t("boost.giftAbove") : undefined}
                  autoComplete="off"
                  disabled={locked}
                />
                <TextField label={t("boost.giftText")} value={b.freeShip.giftText} placeholder={t("boost.giftPlaceholder")} maxLength={60} onChange={(giftText) => set("freeShip", { giftText })} autoComplete="off" disabled={locked} />
              </InlineGrid>
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title={t("boost.catch")} description={t("boost.catchHelp")}>
          <Card>
            <BlockStack gap="300">
              <Checkbox label={t("boost.catchOn")} checked={b.catch.on} disabled={locked || !b.catch.code} onChange={(on) => set("catch", { on })} />
              <TextField label={t("boost.code")} value={b.catch.code} maxLength={BOOST_LIMITS.code} onChange={(code) => set("catch", { code: code.replace(/\s+/g, "").toUpperCase(), on: b.catch.on && !!code.trim() })} helpText={t("boost.codeHelp")} autoComplete="off" disabled={locked} />
              <TextField label={t("boost.catchText")} value={b.catch.text} maxLength={BOOST_LIMITS.text} onChange={(text) => set("catch", { text })} autoComplete="off" disabled={locked} />
              <Text as="p" tone="subdued">{t("boost.catchFair")}</Text>
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title={t("boost.advent")} description={t("boost.adventHelp")}>
          <Card>
            <BlockStack gap="300">
              <Checkbox label={t("boost.adventOn")} checked={b.advent.on} disabled={locked || !b.advent.start} onChange={(on) => set("advent", { on })} />
              <InlineGrid columns={{ xs: 1, sm: 3 }} gap="300">
                <TextField label={t("boost.adventTitle")} value={b.advent.title} placeholder={t("boost.advent")} maxLength={60} onChange={(title) => set("advent", { title })} autoComplete="off" disabled={locked} />
                <TextField label={t("boost.start")} type="date" value={b.advent.start} onChange={(start) => set("advent", { start })} autoComplete="off" disabled={locked} />
                <Select
                  label={t("boost.days")}
                  options={Array.from({ length: BOOST_LIMITS.doors }, (_, i) => String(i + 1))}
                  value={String(b.advent.days)}
                  onChange={(v) => set("advent", { days: Number(v) })}
                  disabled={locked}
                />
              </InlineGrid>
              <Text as="p" tone="subdued">{t("boost.adventCodes")}</Text>
              {doors.map((d, i) => (
                <BlockStack key={i} gap="200">
                  <InlineGrid columns={{ xs: 1, sm: "1fr 3fr 2fr 3fr auto" }} gap="200" alignItems="end">
                    <Text as="span" fontWeight="semibold">{t("boost.door", { day: i + 1 })}</Text>
                    <TextField label={t("boost.doorText")} labelHidden={i > 0} value={d.text} maxLength={BOOST_LIMITS.text} onChange={(text) => setDoor(i, { text })} autoComplete="off" disabled={locked} />
                    <TextField label={t("boost.doorCode")} labelHidden={i > 0} value={d.code} maxLength={BOOST_LIMITS.code} onChange={(code) => setDoor(i, { code: code.replace(/\s+/g, "").toUpperCase() })} autoComplete="off" disabled={locked} />
                    <TextField label={t("boost.doorLink")} labelHidden={i > 0} value={d.link} placeholder="/collections/…" onChange={(link) => setDoor(i, { link })} autoComplete="off" disabled={locked} />
                    <Button variant="plain" onClick={() => setOpenDoor(openDoor === i ? null : i)} disclosure={openDoor === i ? "up" : "down"} disabled={locked}>
                      {d.image || d.product ? t("boost.doorExtrasSet") : t("boost.doorExtras")}
                    </Button>
                  </InlineGrid>
                  {openDoor === i && (
                    <InlineGrid columns={{ xs: 1, sm: 2 }} gap="300">
                      <BlockStack gap="200">
                        <Text as="span">{t("boost.doorProduct")}</Text>
                        {d.product ? (
                          <InlineStack gap="300" blockAlign="center">
                            {d.p?.i && <Thumbnail source={d.p.i} alt="" size="small" />}
                            <Text as="span">{d.p?.t ?? d.product}</Text>
                            <Button variant="plain" tone="critical" onClick={() => setDoor(i, { product: "", p: undefined })}>{t("common.remove")}</Button>
                          </InlineStack>
                        ) : (
                          <InlineStack>
                            <Button onClick={() => pickProduct(i)}>{t("boost.pickProduct")}</Button>
                          </InlineStack>
                        )}
                        <Text as="p" tone="subdued">{t("boost.doorProductHelp")}</Text>
                      </BlockStack>
                      <ImageUpload label={t("boost.doorImage")} value={d.image} onChange={(image) => setDoor(i, { image })} />
                    </InlineGrid>
                  )}
                </BlockStack>
              ))}
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title={t("boost.deadlines")} description={t("boost.deadlinesHelp")}>
          <Card>
            <BlockStack gap="300">
              <Checkbox label={t("boost.deadlinesOn")} checked={b.deadlines.on} disabled={locked || !items.some((d) => d.date)} onChange={(on) => set("deadlines", { on })} />
              {items.map((d, i) => (
                <InlineGrid key={i} columns={{ xs: 1, sm: "2fr 2fr 3fr auto" }} gap="200" alignItems="end">
                  <TextField label={t("boost.countries")} value={d.countries.join(", ")} placeholder="US, CA" onChange={(v) => setItem(i, { countries: v.toUpperCase().split(/[\s,;]+/).filter(Boolean) })} autoComplete="off" disabled={locked} />
                  <TextField label={t("boost.date")} type="date" value={d.date} onChange={(date) => setItem(i, { date })} autoComplete="off" disabled={locked} />
                  <TextField label={t("boost.dlText")} value={d.text} maxLength={BOOST_LIMITS.text} onChange={(text) => setItem(i, { text })} helpText={t("boost.dlTextHelp")} autoComplete="off" disabled={locked} />
                  <Button onClick={() => set("deadlines", { items: items.filter((_, j) => j !== i) })} disabled={locked}>{t("common.remove")}</Button>
                </InlineGrid>
              ))}
              <InlineStack>
                <Button onClick={() => set("deadlines", { items: [...items, { countries: [], date: "", text: "" }] })} disabled={locked || items.length >= BOOST_LIMITS.deadlines}>
                  {t("boost.addDeadline")}
                </Button>
              </InlineStack>
              <Text as="p" tone="subdued">{t("boost.countriesHelp")} {t("boost.deadlinesTrue")}</Text>
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title={t("boost.cutoff")} description={t("boost.cutoffHelp")}>
          <Card>
            <BlockStack gap="300">
              <Checkbox label={t("boost.cutoffOn")} checked={b.cutoff.on} disabled={locked || !b.cutoff.days.length} onChange={(on) => set("cutoff", { on })} />
              <InlineGrid columns={{ xs: 1, sm: 2 }} gap="300">
                <TextField label={t("boost.cutoffTime")} type="time" value={b.cutoff.time} onChange={(time) => set("cutoff", { time })} autoComplete="off" disabled={locked} helpText={t("boost.cutoffTimeHelp", { tz: data.tz })} />
                <TextField label={t("boost.cutoffText")} value={b.cutoff.text} maxLength={BOOST_LIMITS.text} placeholder={t("boost.cutoffPlaceholder")} onChange={(text) => set("cutoff", { text })} autoComplete="off" disabled={locked} helpText={t("boost.cutoffTextHelp")} />
              </InlineGrid>
              <BlockStack gap="100">
                <Text as="span">{t("boost.cutoffDays")}</Text>
                <InlineStack gap="300">
                  {WEEK.map((d) => (
                    <Checkbox
                      key={d}
                      label={weekday(d)}
                      checked={b.cutoff.days.includes(d)}
                      disabled={locked}
                      onChange={(on) => {
                        const days = on ? [...b.cutoff.days, d].sort() : b.cutoff.days.filter((x) => x !== d);
                        set("cutoff", { days, on: b.cutoff.on && days.length > 0 });
                      }}
                    />
                  ))}
                </InlineStack>
              </BlockStack>
              <TextField
                label={t("boost.holidays")}
                value={holidays}
                placeholder="2026-12-25, 2026-12-26, 2027-01-01"
                onChange={(v) => {
                  setHolidays(v);
                  set("cutoff", { holidays: v.split(/[\s,;]+/).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)) });
                }}
                helpText={t("boost.holidaysHelp")}
                autoComplete="off"
                disabled={locked}
              />
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title={t("boost.stats")} description={t("boost.statsHelp")}>
          <Card>
            <BlockStack gap="300">
              <Checkbox label={t("boost.statsOn")} checked={b.stats} disabled={locked} onChange={(stats) => setB({ ...b, stats })} />
              <Numbers n={data.numbers} />
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title={t("boost.south")} description={t("boost.southHelp")}>
          <Card>
            <Checkbox label={t("boost.southOn")} checked={b.south} onChange={(south) => setB({ ...b, south })} />
          </Card>
        </Layout.AnnotatedSection>

        <Layout.AnnotatedSection title={t("boost.uplift")} description={t("boost.upliftHelp")}>
          <Card>
            <BlockStack gap="300">
              {!can.uplift(data.plan) && <Banner tone="info" action={{ content: t("common.seePlans"), url: "/app/billing" }}>{t("issue.uplift")}</Banner>}
              <Checkbox label={t("boost.upliftOn")} checked={b.uplift.on} disabled={!can.uplift(data.plan)} onChange={(on) => set("uplift", { on })} />
              <Select
                label={t("boost.holdout")}
                options={[5, 10, 20, 30, 50].map((n) => ({ label: `${n} %`, value: String(n) }))}
                value={String(b.uplift.holdout)}
                onChange={(v) => set("uplift", { holdout: Number(v) })}
                disabled={!can.uplift(data.plan)}
              />
              <Text as="p" tone="subdued">{t("boost.upliftPrivacy")}</Text>
              {data.boost.uplift.id && can.uplift(data.plan) && (
                <InlineStack>
                  <Button onClick={() => save(true)} disabled={!b.uplift.on || fetcher.state !== "idle"}>{t("boost.newTest")}</Button>
                </InlineStack>
              )}
              <Results r={data.results} currency={data.boost.currency} />
            </BlockStack>
          </Card>
        </Layout.AnnotatedSection>
      </Layout>
    </Page>
  );
}

function Results({ r, currency }: { r: UpliftResult | null; currency: string }) {
  const { t, lang } = useI18n();
  const money = (n: number) => {
    try {
      return new Intl.NumberFormat(lang, { style: "currency", currency }).format(n);
    } catch {
      return `${n.toFixed(2)} ${currency}`;
    }
  };
  if (!r || r.holdout.sessions + r.decorated.sessions === 0) return <Text as="p" tone="subdued">{t("boost.noResults")}</Text>;
  const tone = r.verdict === "better" ? "success" : r.verdict === "worse" ? "critical" : undefined;
  return (
    <BlockStack gap="200">
      <Text as="h3" variant="headingSm">{t("boost.results")}</Text>
      <InlineGrid columns={2} gap="300">
        {([["boost.groupH", r.holdout], ["boost.groupD", r.decorated]] as [MsgKey, UpliftResult["holdout"]][]).map(([k, g]) => (
          <Card key={k} background="bg-surface-secondary">
            <BlockStack gap="100">
              <Text as="p" fontWeight="semibold">{t(k)}</Text>
              <Text as="p">{t("boost.sessions", { count: g.sessions })}</Text>
              <Text as="p">{t("boost.rate", { rate: pct(g.rate) })}</Text>
              <Text as="p">{t("boost.orders", { count: g.orders, rate: pct(g.cr) })}</Text>
              {g.aov > 0 && <Text as="p">{t("boost.rpv", { value: money(g.rpv / 100) })} · {t("boost.aov", { value: money(g.aov / 100) })}</Text>}
            </BlockStack>
          </Card>
        ))}
      </InlineGrid>
      {r.lift != null && r.verdict !== "early" && <Text as="p">{t("boost.lift", { lift: signed(r.lift) })}</Text>}
      <Text as="p" tone={tone}>{t(`boost.verdict.${r.verdict}` as MsgKey)}</Text>
      {r.orderVerdict !== "early" && r.orderLift != null && <Text as="p">{t("boost.orderLift", { lift: signed(r.orderLift) })}</Text>}
      {r.orderVerdict !== "early" && r.rpvLift != null && <Text as="p">{t("boost.rpvLift", { lift: signed(r.rpvLift) })}</Text>}
      <Text as="p" tone={r.orderVerdict === "better" ? "success" : r.orderVerdict === "worse" ? "critical" : undefined}>{t(`boost.orderVerdict.${r.orderVerdict}` as MsgKey)}</Text>
      <Text as="p" tone="subdued">{t("boost.revenueNote")}</Text>
    </BlockStack>
  );
}

/** Per tool: how many visits saw it, and what share of those did something with it. */
const TOOLS: { title: MsgKey; seen: StatKey; acts: StatKey[] }[] = [
  { title: "boost.statsPromo", seen: "rb.v", acts: ["rb.c"] },
  { title: "boost.freeShip", seen: "fs.v", acts: ["fs.g", "fs.2"] },
  { title: "boost.catch", seen: "ca.v", acts: ["ca.c", "ca.k"] },
  { title: "boost.advent", seen: "ad.v", acts: ["ad.o", "ad.k", "ad.p"] },
  { title: "boost.deadlines", seen: "dl.v", acts: [] },
  { title: "boost.cutoff", seen: "co.v", acts: [] },
];

function Numbers({ n }: { n: ToolNumbers }) {
  const { t, lang } = useI18n();
  const fmt = (x: number) => new Intl.NumberFormat(lang).format(x);
  const rows = TOOLS.filter((r) => n[r.seen]);
  if (!rows.length) return <Text as="p" tone="subdued">{t("boost.statsEmpty")}</Text>;
  return (
    <BlockStack gap="300">
      <Text as="h3" variant="headingSm">{t("boost.statsLast30")}</Text>
      {rows.map((r) => {
        const seen = n[r.seen] ?? 0;
        return (
          <BlockStack key={r.seen} gap="050">
            <InlineStack align="space-between">
              <Text as="span" fontWeight="semibold">{t(r.title)}</Text>
              <Text as="span">{t("boost.sessions", { count: fmt(seen) })}</Text>
            </InlineStack>
            {r.acts.map((k) => (
              <InlineStack key={k} align="space-between">
                <Text as="span" tone="subdued">{t(`stat.${k}` as MsgKey)}</Text>
                <Text as="span" tone="subdued">{fmt(n[k] ?? 0)} · {pct(seen ? Math.min(1, (n[k] ?? 0) / seen) : 0)}</Text>
              </InlineStack>
            ))}
          </BlockStack>
        );
      })}
      <Text as="p" tone="subdued">{t("boost.statsNote")}</Text>
    </BlockStack>
  );
}
