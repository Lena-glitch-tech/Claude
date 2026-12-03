import { useEffect, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useFetcher, useLoaderData } from "@remix-run/react";
import { Banner, BlockStack, Card, Checkbox, InlineStack, Layout, Page, Select, Text, TextField, Tabs } from "@shopify/polaris";
import { can, OCCASION_META, OCCASIONS, PAGE_TYPES, parsePack, planViolations, STYLE_META, STYLES, OCCASION_DEFAULTS, type Pack, type PageType } from "@festoon/core";
import { authenticate } from "../shopify.server";
import { loadShop, updateConfig } from "../lib/shop.server";
import { getBilling } from "../lib/billing.server";
import { getThemeInfo } from "../lib/theme.server";
import { publish } from "../lib/publish.server";
import { ElementSettings } from "../components/ElementSettings";
import { PaletteEditor } from "../components/PaletteEditor";
import { PlacementEditor } from "../components/PlacementEditor";
import { PackPreview } from "../components/PackPreview";
import { LockBadge, UpgradeBanner } from "../components/PlanGate";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const [{ config }, billing, theme] = await Promise.all([loadShop(session.shop), getBilling(admin), getThemeInfo(admin)]);
  const pack = config.packs.find((p) => p.id === params.id);
  if (!pack) throw new Response("Pack not found", { status: 404 });
  return { pack, plan: billing.plan, a11y: config.a11y, poweredBy: config.poweredBy, isActive: config.activePackId === pack.id, themePalette: theme.palette?.palette ?? null, shop: session.shop };
};

export const action = async ({ request, params }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const body = await request.json();
  if (body.intent === "delete") {
    await updateConfig(session.shop, (c) => {
      c.packs = c.packs.filter((p) => p.id !== params.id);
      c.schedule = c.schedule.filter((e) => e.packId !== params.id);
      if (c.activePackId === params.id) c.activePackId = null;
    });
    await publish(admin, session.shop);
    return { ok: true, deleted: true, violations: [] as string[], warnings: [] as string[] };
  }
  const warnings: string[] = [];
  const pack = parsePack({ ...body.pack, id: params.id }, (w) => warnings.push(w), OCCASION_DEFAULTS);
  if (!pack) throw new Response("Invalid pack", { status: 400 });
  await updateConfig(session.shop, (c) => {
    c.packs = c.packs.map((p) => (p.id === pack.id ? pack : p));
    if (body.makeActive) c.activePackId = pack.id;
  });
  const result = await publish(admin, session.shop);
  return { ok: true, deleted: false, violations: result.violations, warnings };
};

const PAGE_LABELS: Record<PageType, string> = { all: "All pages", home: "Home page", collection: "Collections", product: "Products", cart: "Cart", page: "Pages", blog: "Blog", search: "Search", other: "Other" };

export default function Editor() {
  const data = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const [pack, setPack] = useState<Pack>(data.pack);
  const [tab, setTab] = useState(0);
  const dirty = JSON.stringify(pack) !== JSON.stringify(data.pack);
  useEffect(() => setPack(data.pack), [data.pack]);

  const save = (makeActive = false) => fetcher.submit({ pack, makeActive } as never, { method: "post", encType: "application/json" });
  const violations = planViolations({ v: 1, enabled: true, plan: data.plan, planExpiresAt: 0, poweredBy: true, perf: "auto", a11y: data.a11y, tz: "UTC", activePackId: pack.id, packs: [pack], schedule: [] }, data.plan);
  const t = pack.targeting;
  const togglePage = (p: PageType, on: boolean) => {
    let pages = on ? [...new Set([...t.pages, p])] : t.pages.filter((x) => x !== p);
    if (p === "all" && on) pages = ["all"];
    else if (on) pages = pages.filter((x) => x !== "all");
    setPack({ ...pack, targeting: { ...t, pages } });
  };
  const lines = (v: string) => v.split("\n").map((s) => s.trim()).filter(Boolean);

  return (
    <Page
      title={pack.name}
      backAction={{ url: "/app/gallery" }}
      titleMetadata={dirty ? <Text as="span" tone="caution">Unsaved changes</Text> : undefined}
      primaryAction={{ content: data.isActive ? "Save" : "Save & make live", loading: fetcher.state !== "idle", disabled: !dirty && data.isActive, onAction: () => save(!data.isActive) }}
      secondaryActions={[
        { content: "Save", disabled: !dirty, onAction: () => save(false) },
        { content: "View on store", url: `https://${data.shop}/?festoon_preview=${pack.id}`, target: "_blank" },
        { content: "Delete", destructive: true, onAction: () => confirm("Delete this pack and its schedule entries?") && fetcher.submit({ intent: "delete" }, { method: "post", encType: "application/json" }) },
      ]}
    >
      <Layout>
        {fetcher.data?.deleted && (
          <Layout.Section>
            <Banner tone="success" title="Pack deleted" action={{ content: "Back to gallery", url: "/app/gallery" }} />
          </Layout.Section>
        )}
        {violations.length > 0 && (
          <Layout.Section>
            <UpgradeBanner violations={violations} />
          </Layout.Section>
        )}
        {fetcher.data?.ok && !fetcher.data.deleted && fetcher.state === "idle" && !dirty && (
          <Layout.Section>
            <Banner tone="success" title="Saved and published to your storefront" />
          </Layout.Section>
        )}
        <Layout.Section>
          <Card>
            <Tabs
              tabs={[
                { id: "placement", content: "Placement (your store)" },
                { id: "demo", content: "Quick preview" },
              ]}
              selected={tab}
              onSelect={setTab}
            >
              <div style={{ paddingTop: 12 }}>
                {tab === 0 ? (
                  <PlacementEditor pack={pack} onChange={setPack} a11y={data.a11y} poweredBy={data.poweredBy} />
                ) : (
                  <BlockStack gap="300">
                    <PackPreview pack={pack} height={320} />
                    <PackPreview pack={pack} height={420} mobile />
                  </BlockStack>
                )}
              </div>
            </Tabs>
          </Card>
        </Layout.Section>
        <Layout.Section variant="oneThird">
          <BlockStack gap="400">
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">Pack</Text>
                <TextField label="Name" value={pack.name} onChange={(v) => setPack({ ...pack, name: v })} autoComplete="off" />
                <Select label="Occasion" options={OCCASIONS.map((o) => ({ label: OCCASION_META[o].label, value: o }))} value={pack.occasion} onChange={(v) => setPack({ ...pack, occasion: v as Pack["occasion"] })} />
                <InlineStack gap="200" blockAlign="end">
                  <div style={{ flex: 1 }}>
                    <Select label="Style" options={STYLES.map((s) => ({ label: `${STYLE_META[s].label}${can.useStyle(data.plan, s) ? "" : " (paid)"}`, value: s }))} value={pack.style} onChange={(v) => setPack({ ...pack, style: v as Pack["style"] })} helpText={STYLE_META[pack.style].description} />
                  </div>
                  {!can.useStyle(data.plan, pack.style) && <LockBadge />}
                </InlineStack>
              </BlockStack>
            </Card>
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">Colors</Text>
                <PaletteEditor palette={pack.palette} onChange={(palette) => setPack({ ...pack, palette })} themePalette={data.themePalette} occasionPalette={OCCASION_META[pack.occasion].palette} />
              </BlockStack>
            </Card>
            <ElementSettings pack={pack} plan={data.plan} onChange={setPack} />
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">Where it shows</Text>
                <BlockStack gap="100">
                  {PAGE_TYPES.filter((p) => p !== "other").map((p) => (
                    <Checkbox key={p} label={PAGE_LABELS[p]} checked={t.pages.includes(p)} onChange={(v) => togglePage(p, v)} />
                  ))}
                </BlockStack>
                <TextField label="Also show on (one path per line)" multiline={3} value={t.include.join("\n")} onChange={(v) => setPack({ ...pack, targeting: { ...t, include: lines(v) } })} autoComplete="off" placeholder="/collections/holiday*" helpText="Use * as a wildcard." />
                <TextField label="Never show on" multiline={3} value={t.exclude.join("\n")} onChange={(v) => setPack({ ...pack, targeting: { ...t, exclude: lines(v) } })} autoComplete="off" placeholder="/pages/contact" />
              </BlockStack>
            </Card>
          </BlockStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
