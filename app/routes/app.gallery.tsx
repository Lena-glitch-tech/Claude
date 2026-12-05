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
  OCCASION_META,
  OCCASIONS,
  PLANS,
  STYLE_META,
  STYLES,
  type Collection,
  type Occasion,
  type Style,
} from "@festoon/core";
import { authenticate } from "../shopify.server";
import { loadShop, updateConfig } from "../lib/shop.server";
import { getBilling } from "../lib/billing.server";
import { publish } from "../lib/publish.server";
import { PackPreview } from "../components/PackPreview";
import { LockBadge } from "../components/PlanGate";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const [{ config }, billing] = await Promise.all([loadShop(session.shop), getBilling(admin)]);
  return { plan: billing.plan, activePackId: config.activePackId, packIds: config.packs.map((p) => p.id) };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const form = await request.formData();
  const occasion = String(form.get("occasion")) as Occasion;
  const style = String(form.get("style")) as Style;
  if (!OCCASIONS.includes(occasion) || !STYLES.includes(style)) throw new Response("Bad pack", { status: 400 });
  const id = `${occasion}-${style}`;
  await updateConfig(session.shop, (c) => {
    if (!c.packs.some((p) => p.id === id)) c.packs.push(createPack(occasion, style, id));
    if (form.get("intent") === "use") {
      c.activePackId = id;
      if (!c.enabled && form.get("enable") === "true") c.enabled = true;
    }
  });
  if (form.get("intent") === "customize") throw redirect(`/app/packs/${id}`);
  const result = await publish(admin, session.shop);
  return { ok: true, id, violations: result.violations };
};

export default function Gallery() {
  const { plan, activePackId } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const [collection, setCollection] = useState<Collection>("winter-holidays");
  const [occasion, setOccasion] = useState<"all" | Occasion>("all");
  const [style, setStyle] = useState<"all" | Style>("all");
  const meta = COLLECTION_META[collection];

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
    <Page title="Gallery" subtitle={`${COLLECTIONS.length} collections, ${OCCASIONS.length} occasions, ${STYLES.length} styles. Hover a preview to see it move.`} backAction={{ url: "/app" }}>
      <BlockStack gap="400">
        {plan === "free" && (
          <Banner tone="info" title="Free plan: Flat, Doodle and Minimal styles">
            The other {STYLES.length - (PLANS.free.styles?.length ?? 0)} styles, scheduling and more elements come with the{" "}
            <a href="/app/billing">Season Pass or Pro</a>. {PLANS.free.maxLivePacks} pack can be live at a time.
          </Banner>
        )}
        {fetcher.data?.ok && <Banner tone="success" title="Pack applied" onDismiss={() => {}}>Your storefront has been updated.</Banner>}
        <InlineGrid columns={{ xs: 2, sm: 3, md: 4, lg: 7 }} gap="200">
          {COLLECTIONS.map((k) => (
            <Button key={k} pressed={k === collection} onClick={() => pick(k)} size="slim" fullWidth textAlign="start">
              {COLLECTION_META[k].label}
            </Button>
          ))}
        </InlineGrid>
        <Card>
          <BlockStack gap="300">
            <InlineStack align="space-between" blockAlign="center" gap="200">
              <BlockStack gap="100">
                <Text as="h2" variant="headingMd">{meta.label}</Text>
                <Text as="p" tone="subdued">{meta.blurb}</Text>
              </BlockStack>
              <Badge tone="info">{meta.when}</Badge>
            </InlineStack>
            <InlineGrid columns={{ xs: 1, sm: 2 }} gap="300">
              <Select
                label="Occasion"
                options={[{ label: meta.occasions.length > 1 ? `${OCCASION_META[meta.lead].label} (all styles)` : OCCASION_META[meta.lead].label, value: "all" }, ...meta.occasions.map((o) => ({ label: OCCASION_META[o].label, value: o }))]}
                value={occasion}
                onChange={(v) => { setOccasion(v as typeof occasion); setLimit(15); }}
              />
              <Select
                label="Style"
                options={[{ label: "All styles", value: "all" }, ...STYLES.map((s) => ({ label: `${STYLE_META[s].label}${can.useStyle(plan, s) ? "" : " (paid)"}`, value: s }))]}
                value={style}
                onChange={(v) => { setStyle(v as typeof style); setLimit(15); }}
                helpText={style === "all" ? "Pick a style to see it on every occasion in the collection." : `${STYLE_META[style].description}`}
              />
            </InlineGrid>
          </BlockStack>
        </Card>
        <InlineGrid columns={{ xs: 1, sm: 2, lg: 3 }} gap="400">
          {shown.map(({ occasion: o, style: s }) => {
            const pack = createPack(o, s);
            const locked = !can.useStyle(plan, s);
            const isActive = activePackId === pack.id;
            const busy = fetcher.state !== "idle" && fetcher.formData?.get("occasion") === o && fetcher.formData?.get("style") === s;
            return (
              <Card key={pack.id} padding="300">
                <BlockStack gap="300">
                  <PackPreview pack={pack} height={190} animate={false} animateOnHover label={`${OCCASION_META[o].label}, ${STYLE_META[s].label} style`} />
                  <InlineStack align="space-between" blockAlign="center">
                    <BlockStack gap="050">
                      <Text as="h3" variant="headingSm">{OCCASION_META[o].label}</Text>
                      <Text as="span" tone="subdued" variant="bodySm">{STYLE_META[s].label}</Text>
                    </BlockStack>
                    <InlineStack gap="100">
                      {STYLE_META[s].dark && <Badge>Best on dark themes</Badge>}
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
                      {isActive ? "Live" : "Use"}
                    </Button>
                    <Button onClick={() => fetcher.submit({ intent: "customize", occasion: o, style: s }, { method: "post" })}>Customize</Button>
                  </InlineStack>
                </BlockStack>
              </Card>
            );
          })}
        </InlineGrid>
        {limit < cells.length && (
          <InlineStack align="center">
            <Button onClick={() => setLimit((l) => l + 15)}>{`Show more (${cells.length - limit})`}</Button>
          </InlineStack>
        )}
      </BlockStack>
    </Page>
  );
}
