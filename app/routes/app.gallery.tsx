import { useMemo, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { redirect } from "@remix-run/node";
import { useFetcher, useLoaderData } from "@remix-run/react";
import { BlockStack, Button, Card, InlineGrid, InlineStack, Page, Select, Text, Banner } from "@shopify/polaris";
import {
  can,
  createPack,
  OCCASION_GROUP_LABELS,
  OCCASION_META,
  OCCASIONS,
  PLANS,
  STYLE_META,
  STYLES,
  type Occasion,
  type OccasionGroup,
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

const GROUPS = Object.keys(OCCASION_GROUP_LABELS) as OccasionGroup[];

export default function Gallery() {
  const { plan, activePackId } = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const [group, setGroup] = useState<"all" | OccasionGroup>("all");
  const [occasion, setOccasion] = useState<"all" | Occasion>("all");
  const [style, setStyle] = useState<"all" | Style>("all");

  const cells = useMemo(() => {
    const out: { occasion: Occasion; style: Style }[] = [];
    for (const o of OCCASIONS) {
      if (group !== "all" && OCCASION_META[o].group !== group) continue;
      if (occasion !== "all" && o !== occasion) continue;
      for (const s of STYLES) if (style === "all" || s === style) out.push({ occasion: o, style: s });
    }
    return out;
  }, [group, occasion, style]);

  // Rendering 90 live previews at once is heavy; show one style row per occasion unless filtered.
  const [limit, setLimit] = useState(24);
  const shown = cells.slice(0, limit);
  const occasionOptions = [{ label: "All occasions", value: "all" }, ...OCCASIONS.filter((o) => group === "all" || OCCASION_META[o].group === group).map((o) => ({ label: OCCASION_META[o].label, value: o }))];

  return (
    <Page title="Gallery" subtitle={`${OCCASIONS.length} occasions × ${STYLES.length} styles. Hover a preview to see it move.`} backAction={{ url: "/app" }}>
      <BlockStack gap="400">
        {plan === "free" && (
          <Banner tone="info" title="Free plan: Flat and Doodle styles">
            Classy, Realistic and Retro styles, scheduling and more elements come with the{" "}
            <a href="/app/billing">Season Pass or Pro</a>. {PLANS.free.maxLivePacks} pack can be live at a time.
          </Banner>
        )}
        {fetcher.data?.ok && <Banner tone="success" title="Pack applied" onDismiss={() => {}}>Your storefront has been updated.</Banner>}
        <Card>
          <InlineGrid columns={{ xs: 1, sm: 3 }} gap="300">
            <Select label="Category" options={[{ label: "All categories", value: "all" }, ...GROUPS.map((g) => ({ label: OCCASION_GROUP_LABELS[g], value: g }))]} value={group} onChange={(v) => { setGroup(v as typeof group); setOccasion("all"); }} />
            <Select label="Occasion" options={occasionOptions} value={occasion} onChange={(v) => setOccasion(v as typeof occasion)} />
            <Select label="Style" options={[{ label: "All styles", value: "all" }, ...STYLES.map((s) => ({ label: STYLE_META[s].label, value: s }))]} value={style} onChange={(v) => setStyle(v as typeof style)} />
          </InlineGrid>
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
                    {locked && <LockBadge />}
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
            <Button onClick={() => setLimit((l) => l + 24)}>{`Show more (${cells.length - limit})`}</Button>
          </InlineStack>
        )}
      </BlockStack>
    </Page>
  );
}
