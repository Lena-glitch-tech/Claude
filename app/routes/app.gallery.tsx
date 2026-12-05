import { useMemo, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { redirect } from "@remix-run/node";
import { useFetcher, useLoaderData } from "@remix-run/react";
import { Badge, BlockStack, Button, Card, InlineGrid, InlineStack, Page, Select, Text, Banner } from "@shopify/polaris";
import {
  can,
  COLLECTION_META,
  COLLECTIONS,
  createPack,
  OCCASIONS,
  PLANS,
  STYLE_META,
  STYLES,
  type Collection,
  type Occasion,
  type Style,
} from "@glintfox/core";
import { authenticate } from "../shopify.server";
import { loadShop, updateConfig } from "../lib/shop.server";
import { getBilling } from "../lib/billing.server";
import { publish } from "../lib/publish.server";
import { PackPreview } from "../components/PackPreview";
import { LockBadge, UpgradeBanner } from "../components/PlanGate";
import { useI18n } from "../i18n";
import { langOf } from "../i18n/lang.server";
import { Mascot } from "../components/Brand";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const [{ config }, billing] = await Promise.all([loadShop(session.shop), getBilling(admin)]);
  return { plan: billing.plan, activePackId: config.activePackId, packIds: config.packs.map((p) => p.id), lang: await langOf(request, session.shop) };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const form = await request.formData();
  const occasion = String(form.get("occasion")) as Occasion;
  const style = String(form.get("style")) as Style;
  if (!OCCASIONS.includes(occasion) || !STYLES.includes(style)) throw new Response("Bad pack", { status: 400 });
  const id = `${occasion}-${style}`;
  const lang = await langOf(request, session.shop);
  await updateConfig(session.shop, (c) => {
    if (!c.packs.some((p) => p.id === id)) c.packs.push(createPack(occasion, style, id, lang));
    if (form.get("intent") === "use") {
      c.activePackId = id;
      if (!c.enabled && form.get("enable") === "true") c.enabled = true;
    }
  });
  if (form.get("intent") === "customize") throw redirect(`/app/packs/${id}`);
  const result = await publish(admin, session.shop);
  return { ok: true, id, issues: result.issues };
};

export default function Gallery() {
  const { plan, activePackId, lang } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const { t, occ, style: styleName, styleDesc, col } = useI18n();
  const [collection, setCollection] = useState<Collection>("winter-holidays");
  const [occasion, setOccasion] = useState<"all" | Occasion>("all");
  const [style, setStyle] = useState<"all" | Style>("all");
  const meta = COLLECTION_META[collection];
  const text = col(collection);

  const cells = useMemo(() => {
    const out: { occasion: Occasion; style: Style }[] = [];
    // Style first, so the first screen shows every style of the collection's main occasion.
    for (const s of STYLES) {
      if (style !== "all" && s !== style) continue;
      for (const o of meta.occasions) if (occasion === "all" ? o === meta.lead || style !== "all" : o === occasion) out.push({ occasion: o, style: s });
    }
    return out;
  }, [meta, occasion, style]);

  // Live previews are heavy: show them in pages.
  const [limit, setLimit] = useState(15);
  const shown = cells.slice(0, limit);
  const pick = (k: Collection) => {
    setCollection(k);
    setOccasion("all");
    setLimit(15);
  };

  return (
    <Page title={t("gallery.title")} subtitle={t("gallery.subtitle", { collections: COLLECTIONS.length, occasions: OCCASIONS.length, styles: STYLES.length })} backAction={{ url: "/app" }}>
      <BlockStack gap="400">
        {plan === "free" && (
          <Banner tone="info" title={t("gallery.freeTitle")} action={{ content: t("common.seePlans"), url: "/app/billing" }}>
            {t("gallery.freeBody", { count: STYLES.length - (PLANS.free.styles?.length ?? 0) })}
          </Banner>
        )}
        {fetcher.data?.issues?.length ? <UpgradeBanner issues={fetcher.data.issues} /> : null}
        {fetcher.data?.ok && <Banner tone="success" title={t("gallery.applied")} onDismiss={() => {}}>{t("gallery.appliedBody")}</Banner>}
        <InlineGrid columns={{ xs: 2, sm: 3, md: 4, lg: 7 }} gap="200">
          {COLLECTIONS.map((k) => (
            <Button key={k} pressed={k === collection} onClick={() => pick(k)} size="slim" fullWidth textAlign="start">
              {col(k).label}
            </Button>
          ))}
        </InlineGrid>
        <Card>
          <InlineStack gap="400" wrap={false} blockAlign="center">
            <Mascot width={104} className="gf-hide-narrow" />
            <div style={{ flex: 1, minWidth: 0 }}>
              <BlockStack gap="300">
                <InlineStack align="space-between" blockAlign="center" gap="200">
                  <BlockStack gap="100">
                    <Text as="h2" variant="headingMd">{text.label}</Text>
                    <Text as="p" tone="subdued">{text.blurb}</Text>
                  </BlockStack>
                  <Badge tone="info">{text.when}</Badge>
                </InlineStack>
                <InlineGrid columns={{ xs: 1, sm: 2 }} gap="300">
                  <Select
                    label={t("gallery.occasion")}
                    options={[{ label: meta.occasions.length > 1 ? t("gallery.allStyles", { occasion: occ(meta.lead) }) : occ(meta.lead), value: "all" }, ...meta.occasions.map((o) => ({ label: occ(o), value: o }))]}
                    value={occasion}
                    onChange={(v) => { setOccasion(v as typeof occasion); setLimit(15); }}
                  />
                  <Select
                    label={t("gallery.style")}
                    options={[{ label: t("gallery.styleAll"), value: "all" }, ...STYLES.map((s) => ({ label: can.useStyle(plan, s) ? styleName(s) : t("common.paidSuffix", { label: styleName(s) }), value: s }))]}
                    value={style}
                    onChange={(v) => { setStyle(v as typeof style); setLimit(15); }}
                    helpText={style === "all" ? t("gallery.styleHelp") : styleDesc(style)}
                  />
                </InlineGrid>
              </BlockStack>
            </div>
          </InlineStack>
        </Card>
        <InlineGrid columns={{ xs: 1, sm: 2, lg: 3 }} gap="400">
          {shown.map(({ occasion: o, style: s }) => {
            const pack = createPack(o, s, undefined, lang);
            const locked = !can.useStyle(plan, s);
            const isActive = activePackId === pack.id;
            const busy = fetcher.state !== "idle" && fetcher.formData?.get("occasion") === o && fetcher.formData?.get("style") === s;
            return (
              <Card key={pack.id} padding="300">
                <BlockStack gap="300">
                  <PackPreview pack={pack} height={190} animate={false} animateOnHover label={t("gallery.previewLabel", { occasion: occ(o), style: styleName(s) })} />
                  <InlineStack align="space-between" blockAlign="center">
                    <BlockStack gap="050">
                      <Text as="h3" variant="headingSm">{occ(o)}</Text>
                      <Text as="span" tone="subdued" variant="bodySm">{styleName(s)}</Text>
                    </BlockStack>
                    <InlineStack gap="100">
                      {STYLE_META[s].dark && <Badge>{t("gallery.dark")}</Badge>}
                      {locked && <LockBadge />}
                    </InlineStack>
                  </InlineStack>
                  <InlineStack gap="200">
                    <Button
                      variant="primary"
                      disabled={isActive}
                      loading={busy && fetcher.formData?.get("intent") === "use"}
                      onClick={() => fetcher.submit({ intent: "use", occasion: o, style: s, enable: "true" }, { method: "post" })}
                    >
                      {isActive ? t("gallery.live") : t("gallery.use")}
                    </Button>
                    <Button onClick={() => fetcher.submit({ intent: "customize", occasion: o, style: s }, { method: "post" })}>{t("gallery.customize")}</Button>
                  </InlineStack>
                </BlockStack>
              </Card>
            );
          })}
        </InlineGrid>
        {limit < cells.length && (
          <InlineStack align="center">
            <Button onClick={() => setLimit((l) => l + 15)}>{t("gallery.more", { count: cells.length - limit })}</Button>
          </InlineStack>
        )}
      </BlockStack>
    </Page>
  );
}
