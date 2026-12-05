import { useEffect, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useFetcher, useLoaderData } from "@remix-run/react";
import { Banner, BlockStack, Button, Card, Checkbox, InlineStack, Layout, Page, Select, Text, TextField, Tabs } from "@shopify/polaris";
import { can, OCCASION_META, OCCASIONS, PAGE_TYPES, parsePack, planIssues, STYLES, OCCASION_DEFAULTS, type Pack, type PageType, type PlanIssue } from "@glintfox/core";
import { authenticate } from "../shopify.server";
import { loadShop, updateConfig } from "../lib/shop.server";
import { getBilling } from "../lib/billing.server";
import { getShopLanguages, getThemeInfo } from "../lib/theme.server";
import { publish } from "../lib/publish.server";
import { ElementSettings } from "../components/ElementSettings";
import { PaletteEditor } from "../components/PaletteEditor";
import { PlacementEditor } from "../components/PlacementEditor";
import { PackPreview } from "../components/PackPreview";
import { LockBadge, UpgradeBanner } from "../components/PlanGate";
import { TranslationsCard } from "../components/TranslationsCard";
import { useI18n, type MsgKey } from "../i18n";
import { Mascot } from "../components/Brand";

export const loader = async ({ request, params }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const [{ config }, billing, theme, languages] = await Promise.all([loadShop(session.shop), getBilling(admin), getThemeInfo(admin), getShopLanguages(admin)]);
  const pack = config.packs.find((p) => p.id === params.id);
  if (!pack) throw new Response("Pack not found", { status: 404 });
  return { pack, plan: billing.plan, a11y: config.a11y, poweredBy: config.poweredBy, isActive: config.activePackId === pack.id, themePalette: theme.palette?.palette ?? null, shop: session.shop, languages };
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
    return { ok: true, deleted: true, issues: [] as PlanIssue[], warnings: [] as string[] };
  }
  const warnings: string[] = [];
  const pack = parsePack({ ...body.pack, id: params.id }, (w) => warnings.push(w), OCCASION_DEFAULTS);
  if (!pack) throw new Response("Invalid pack", { status: 400 });
  await updateConfig(session.shop, (c) => {
    c.packs = c.packs.map((p) => (p.id === pack.id ? pack : p));
    if (body.makeActive) c.activePackId = pack.id;
  });
  const result = await publish(admin, session.shop);
  return { ok: true, deleted: false, issues: result.issues, warnings };
};


export default function Editor() {
  const data = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const [pack, setPack] = useState<Pack>(data.pack);
  const [tab, setTab] = useState(0);
  const { t: tr, occ, style: styleName, styleDesc } = useI18n();
  const dirty = JSON.stringify(pack) !== JSON.stringify(data.pack);
  useEffect(() => setPack(data.pack), [data.pack]);

  const save = (makeActive = false) => fetcher.submit({ pack, makeActive } as never, { method: "post", encType: "application/json" });
  const issues = planIssues({ v: 1, enabled: true, plan: data.plan, planExpiresAt: 0, poweredBy: true, perf: "auto", a11y: data.a11y, tz: "UTC", activePackId: pack.id, packs: [pack], schedule: [] }, data.plan);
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
      titleMetadata={dirty ? <Text as="span" tone="caution">{tr("pack.unsaved")}</Text> : undefined}
      primaryAction={{ content: data.isActive ? tr("common.save") : tr("pack.saveLive"), loading: fetcher.state !== "idle", disabled: !dirty && data.isActive, onAction: () => save(!data.isActive) }}
      secondaryActions={[
        { content: tr("common.save"), disabled: !dirty, onAction: () => save(false) },
        { content: tr("common.viewOnStore"), url: `https://${data.shop}/?glintfox_preview=${pack.id}`, target: "_blank" },
        { content: tr("common.delete"), destructive: true, onAction: () => confirm(tr("pack.deleteConfirm")) && fetcher.submit({ intent: "delete" }, { method: "post", encType: "application/json" }) },
      ]}
    >
      <Layout>
        {fetcher.data?.deleted && (
          <Layout.Section>
            <Banner tone="success" title={tr("pack.deleted")} action={{ content: tr("pack.backToGallery"), url: "/app/gallery" }} />
          </Layout.Section>
        )}
        {issues.length > 0 && (
          <Layout.Section>
            <UpgradeBanner issues={issues} />
          </Layout.Section>
        )}
        {fetcher.data?.ok && !fetcher.data.deleted && fetcher.state === "idle" && !dirty && (
          <Layout.Section>
            <Card>
              <div role="status">
                <InlineStack gap="300" wrap={false} blockAlign="center">
                  <Mascot width={64} className="gf-hop" />
                  <BlockStack gap="200" inlineAlign="start">
                    <Text as="h2" variant="headingSm">{tr("pack.saved")}</Text>
                    <Button size="slim" url={`https://${data.shop}/?glintfox_preview=${pack.id}`} target="_blank">{tr("common.viewOnStore")}</Button>
                  </BlockStack>
                </InlineStack>
              </div>
            </Card>
          </Layout.Section>
        )}
        <Layout.Section>
          <Card>
            <Tabs
              tabs={[
                { id: "placement", content: tr("pack.tabPlacement") },
                { id: "demo", content: tr("pack.tabPreview") },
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
                <Text as="h2" variant="headingMd">{tr("pack.heading")}</Text>
                <TextField label={tr("pack.name")} value={pack.name} onChange={(v) => setPack({ ...pack, name: v })} autoComplete="off" />
                <Select label={tr("gallery.occasion")} options={OCCASIONS.map((o) => ({ label: occ(o), value: o }))} value={pack.occasion} onChange={(v) => setPack({ ...pack, occasion: v as Pack["occasion"] })} />
                <InlineStack gap="200" blockAlign="end">
                  <div style={{ flex: 1 }}>
                    <Select label={tr("gallery.style")} options={STYLES.map((s) => ({ label: can.useStyle(data.plan, s) ? styleName(s) : tr("common.paidSuffix", { label: styleName(s) }), value: s }))} value={pack.style} onChange={(v) => setPack({ ...pack, style: v as Pack["style"] })} helpText={styleDesc(pack.style)} />
                  </div>
                  {!can.useStyle(data.plan, pack.style) && <LockBadge />}
                </InlineStack>
              </BlockStack>
            </Card>
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">{tr("pack.colors")}</Text>
                <PaletteEditor palette={pack.palette} onChange={(palette) => setPack({ ...pack, palette })} themePalette={data.themePalette} occasionPalette={OCCASION_META[pack.occasion].palette} />
              </BlockStack>
            </Card>
            <ElementSettings pack={pack} plan={data.plan} onChange={setPack} />
            <TranslationsCard pack={pack} languages={data.languages} onChange={setPack} />
            <Card>
              <BlockStack gap="300">
                <Text as="h2" variant="headingMd">{tr("pack.where")}</Text>
                <BlockStack gap="100">
                  {PAGE_TYPES.filter((p) => p !== "other").map((p) => (
                    <Checkbox key={p} label={tr(`page.${p}` as MsgKey)} checked={t.pages.includes(p)} onChange={(v) => togglePage(p, v)} />
                  ))}
                </BlockStack>
                <TextField label={tr("pack.include")} multiline={3} value={t.include.join("\n")} onChange={(v) => setPack({ ...pack, targeting: { ...t, include: lines(v) } })} autoComplete="off" placeholder="/collections/holiday*" helpText={tr("pack.includeHelp")} />
                <TextField label={tr("pack.exclude")} multiline={3} value={t.exclude.join("\n")} onChange={(v) => setPack({ ...pack, targeting: { ...t, exclude: lines(v) } })} autoComplete="off" placeholder="/pages/contact" />
              </BlockStack>
            </Card>
          </BlockStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}
