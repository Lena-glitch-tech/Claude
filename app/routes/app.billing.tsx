import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useFetcher, useLoaderData } from "@remix-run/react";
import { Badge, Banner, BlockStack, Box, Button, Card, InlineGrid, InlineStack, Layout, List, Page, Text } from "@shopify/polaris";
import { BILLING, daysLeft, LEGACY_BILLING, PRICES, yearlySaving, type PlanId } from "@glintfox/core";
import { authenticate } from "../shopify.server";
import { getBilling } from "../lib/billing.server";
import { publish } from "../lib/publish.server";
import { useI18n, type MsgKey } from "../i18n";
import { LegalLinks } from "../components/LegalLinks";
import { Mascot } from "../components/Brand";
import { PLAN_KEYS } from "../components/PlanGate";

type PlanName = (typeof BILLING)[keyof typeof BILLING];
const PLAN_NAMES = Object.values(BILLING) as string[];

function returnUrl(shop: string) {
  const store = shop.replace(/\.myshopify\.com$/, "");
  const handle = process.env.SHOPIFY_APP_HANDLE || "glintfox";
  return `https://admin.shopify.com/store/${store}/apps/${handle}/app/billing?confirmed=1`;
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const billing = await getBilling(admin);
  const confirmed = new URL(request.url).searchParams.get("confirmed") === "1";
  // Returning from the charge approval page: push the new entitlements to the storefront.
  if (confirmed) await publish(admin, session.shop).catch((e) => console.warn("[glintfox] publish after billing failed", e));
  return { billing, daysLeft: daysLeft(billing, Date.now()), confirmed, test: billing.test };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, billing, session } = await authenticate.admin(request);
  const form = await request.formData();
  const intent = String(form.get("intent"));
  if (intent === "subscribe") {
    const plan = String(form.get("plan"));
    if (!PLAN_NAMES.includes(plan)) return Response.json({ error: "Unknown plan" }, { status: 400 });
    const { test } = await getBilling(admin);
    // Throws a redirect to Shopify's approval page.
    await billing.request({ plan: plan as PlanName, isTest: test, returnUrl: returnUrl(session.shop) });
  }
  if (intent === "cancel") {
    const info = await getBilling(admin);
    if (info.subscriptionId) {
      await billing.cancel({ subscriptionId: info.subscriptionId, isTest: info.test, prorate: true });
      await publish(admin, session.shop);
    }
  }
  return Response.json({ ok: true });
};

type Feature = MsgKey | [MsgKey, Record<string, number>];
const FEATURES: Record<PlanId, Feature[]> = {
  free: ["plans.f.free1", "plans.f.free2", "plans.f.free3", "plans.f.free4"],
  holiday: [["plans.f.allFor", { days: PRICES.holidayPass.days }], "plans.f.ribbons", "plans.f.schedule", "plans.f.uploads", ["plans.f.packs", { max: 10 }], "plans.f.oneTime"],
  decor: ["plans.f.allYear", "plans.f.ribbons", "plans.f.schedule", "plans.f.uploads", ["plans.f.packs", { max: 25 }], "plans.f.trial"],
  growth: ["plans.f.everythingDecor", "plans.f.boosters", "plans.f.uplift", "plans.f.geo", ["plans.f.packs", { max: 50 }], "plans.f.trial"],
};
const LEGACY_NAMES: string[] = Object.values(LEGACY_BILLING);

export default function Billing() {
  const { billing, daysLeft: left, confirmed, test } = useLoaderData<typeof loader>();
  const fetcher = useFetcher();
  const busy = (plan: string) => fetcher.state !== "idle" && fetcher.formData?.get("plan") === plan;
  const buy = (plan: string) => fetcher.submit({ intent: "subscribe", plan }, { method: "post" });
  const current = billing.plan;
  const { t, lang } = useI18n();
  const money = (n: number) => new Intl.NumberFormat(lang, { style: "currency", currency: "USD", minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);
  const features = (p: PlanId) => FEATURES[p].map((f) => (typeof f === "string" ? t(f) : t(f[0], f[1])));
  const subscribed = billing.source === "subscription";
  const cancelling = fetcher.state !== "idle" && fetcher.formData?.get("intent") === "cancel";
  const subNote = !subscribed
    ? undefined
    : LEGACY_NAMES.includes(billing.subscriptionName ?? "")
      ? t("plans.legacy", { name: billing.subscriptionName ?? "" })
      : t("plans.billedAs", { name: billing.subscriptionName ?? "" });
  /** Monthly and yearly buttons for a subscription plan, or Cancel when it is the current one. */
  const subscribe = (plan: "decor" | "growth", monthly: PlanName, annual: PlanName, saving: number) =>
    current === plan && subscribed ? (
      <Button tone="critical" variant="plain" loading={cancelling} onClick={() => fetcher.submit({ intent: "cancel" }, { method: "post" })}>{t("plans.cancel")}</Button>
    ) : (
      <BlockStack gap="200">
        <Button variant={plan === "growth" || current === "free" ? "primary" : "secondary"} loading={busy(monthly)} onClick={() => buy(monthly)}>{subscribed ? t("plans.monthlyPlain") : t("plans.monthly")}</Button>
        <Button loading={busy(annual)} onClick={() => buy(annual)}>{t("plans.yearly", { pct: saving })}</Button>
      </BlockStack>
    );

  return (
    <Page title={t("plans.title")} backAction={{ url: "/app" }}>
      <Layout>
        {confirmed && current === "free" && (
          <Layout.Section>
            <Banner tone="warning">{t("plans.declined")}</Banner>
          </Layout.Section>
        )}
        {confirmed && current !== "free" && (
          <Layout.Section>
            <Card>
              <div role="status">
                <InlineStack gap="400" wrap={false} blockAlign="center">
                  <Mascot width={88} className="gf-hop" />
                  <BlockStack gap="300" inlineAlign="start">
                    <Text as="h2" variant="headingMd">{t("plans.thanks", { plan: t(PLAN_KEYS[current]) })}</Text>
                    <Button url="/app/gallery" variant="primary">{t("home.browse")}</Button>
                  </BlockStack>
                </InlineStack>
              </div>
            </Card>
          </Layout.Section>
        )}
        {test && (
          <Layout.Section>
            <Banner tone="info">{t("plans.test")}</Banner>
          </Layout.Section>
        )}
        <Layout.Section>
          <InlineGrid columns={{ xs: 1, sm: 2, xl: 4 }} gap="400">
            <PlanCard title={t("plans.free")} price={money(0)} features={features("free")} current={current === "free"} />
            <PlanCard
              title={t("plans.holiday")}
              tag={t("plans.tag.holiday")}
              price={money(PRICES.holidayPass.amount)}
              cadence={t("plans.oneTime", { days: PRICES.holidayPass.days })}
              features={features("holiday")}
              current={current === "holiday"}
              note={current === "holiday" && left !== null ? t("plans.daysLeftNote", { days: left, more: PRICES.holidayPass.days }) : undefined}
              action={
                subscribed ? undefined : (
                  <Button variant="secondary" loading={busy(BILLING.HOLIDAY_PASS)} onClick={() => buy(BILLING.HOLIDAY_PASS)}>
                    {current === "holiday" ? t("plans.extend", { days: PRICES.holidayPass.days }) : t("plans.getHoliday")}
                  </Button>
                )
              }
            />
            <PlanCard
              title={t("plans.decor")}
              tag={t("plans.tag.decor")}
              price={t("plans.perMonth", { price: money(PRICES.decorMonthly.amount) })}
              cadence={t("plans.orYear", { price: money(PRICES.decorAnnual.amount) })}
              features={features("decor")}
              current={current === "decor"}
              note={current === "decor" ? subNote : undefined}
              action={subscribe("decor", BILLING.DECOR_MONTHLY, BILLING.DECOR_ANNUAL, yearlySaving(PRICES.decorMonthly.amount, PRICES.decorAnnual.amount))}
            />
            <PlanCard
              title={t("plans.growth")}
              tag={t("plans.tag.growth")}
              price={t("plans.perMonth", { price: money(PRICES.growthMonthly.amount) })}
              cadence={t("plans.orYear", { price: money(PRICES.growthAnnual.amount) })}
              features={features("growth")}
              current={current === "growth"}
              note={current === "growth" ? subNote : undefined}
              action={subscribe("growth", BILLING.GROWTH_MONTHLY, BILLING.GROWTH_ANNUAL, yearlySaving(PRICES.growthMonthly.amount, PRICES.growthAnnual.amount))}
            />
          </InlineGrid>
        </Layout.Section>
        <Layout.Section>
          <InlineStack gap="400" wrap={false} blockAlign="center">
            <Mascot width={96} className="gf-hide-narrow" />
            <BlockStack gap="200">
              <Text as="p" tone="subdued">
                {t("plans.footer")}
              </Text>
              <Text as="p" tone="subdued">{t("billing.agree")}</Text>
              <LegalLinks only={["terms", "privacy", "dpa"]} />
            </BlockStack>
          </InlineStack>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

function PlanCard(props: { title: string; tag?: string; price: string; cadence?: string; features: string[]; current: boolean; note?: string; action?: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <Card>
      <BlockStack gap="300">
        <Text as="h2" variant="headingMd">
          {props.title} {props.current && <Badge tone="success">{t("plans.current")}</Badge>}
        </Text>
        {props.tag && <Text as="p" tone="subdued">{props.tag}</Text>}
        <BlockStack gap="050">
          <Text as="p" variant="headingXl">{props.price}</Text>
          {props.cadence && <Text as="p" tone="subdued">{props.cadence}</Text>}
        </BlockStack>
        <List>{props.features.map((f) => <List.Item key={f}>{f}</List.Item>)}</List>
        {props.note && <Text as="p" tone="subdued">{props.note}</Text>}
        {props.action && <Box>{props.action}</Box>}
      </BlockStack>
    </Card>
  );
}
