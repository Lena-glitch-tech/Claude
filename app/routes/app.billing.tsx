import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useFetcher, useLoaderData } from "@remix-run/react";
import { Badge, Banner, BlockStack, Box, Button, Card, InlineGrid, InlineStack, Layout, List, Page, Text } from "@shopify/polaris";
import { BILLING, daysLeft, PRICES, type PlanId } from "@glintfox/core";
import { authenticate, isTestBilling } from "../shopify.server";
import { getBilling } from "../lib/billing.server";
import { publish } from "../lib/publish.server";
import { useI18n, type MsgKey } from "../i18n";
import { LegalLinks } from "../components/LegalLinks";
import { Mascot } from "../components/Brand";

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
  return { billing, daysLeft: daysLeft(billing, Date.now()), confirmed, test: isTestBilling() };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const { admin, billing, session } = await authenticate.admin(request);
  const form = await request.formData();
  const intent = String(form.get("intent"));
  if (intent === "subscribe") {
    const plan = String(form.get("plan"));
    if (!PLAN_NAMES.includes(plan)) return Response.json({ error: "Unknown plan" }, { status: 400 });
    // Throws a redirect to Shopify's approval page.
    await billing.request({ plan: plan as PlanName, isTest: isTestBilling(), returnUrl: returnUrl(session.shop) });
  }
  if (intent === "cancel") {
    const info = await getBilling(admin);
    if (info.subscriptionId) {
      await billing.cancel({ subscriptionId: info.subscriptionId, isTest: isTestBilling(), prorate: true });
      await publish(admin, session.shop);
    }
  }
  return Response.json({ ok: true });
};

const FEATURES: Record<PlanId, MsgKey[]> = {
  free: ["plans.f.free1", "plans.f.free2", "plans.f.free3", "plans.f.free4"],
  season: ["plans.f.season1", "plans.f.season2", "plans.f.season3", "plans.f.season4", "plans.f.season5", "plans.f.season6"],
  pro: ["plans.f.pro1", "plans.f.pro2", "plans.f.pro3", "plans.f.pro4", "plans.f.pro5"],
};
const PLAN_KEYS: Record<PlanId, MsgKey> = { free: "plans.free", season: "plans.season", pro: "plans.pro" };

export default function Billing() {
  const { billing, daysLeft: left, confirmed, test } = useLoaderData<typeof loader>();
  const fetcher = useFetcher();
  const busy = (plan: string) => fetcher.state !== "idle" && fetcher.formData?.get("plan") === plan;
  const buy = (plan: string) => fetcher.submit({ intent: "subscribe", plan }, { method: "post" });
  const current = billing.plan;
  const { t, lang } = useI18n();
  const money = (n: number) => new Intl.NumberFormat(lang, { style: "currency", currency: "USD", minimumFractionDigits: n % 1 ? 2 : 0 }).format(n);
  const features = (p: PlanId) => FEATURES[p].map((k) => t(k));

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
                  <Mascot width={88} className="gf-thanks-mascot" />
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
          <InlineGrid columns={{ xs: 1, md: 3 }} gap="400">
            <PlanCard title={t("plans.free")} price={money(0)} features={features("free")} current={current === "free"} />
            <PlanCard
              title={t("plans.season")}
              price={money(PRICES.seasonPass.amount)}
              cadence={t("plans.oneTime", { days: PRICES.seasonPass.days })}
              features={features("season")}
              current={current === "season"}
              note={current === "season" && left !== null ? t("plans.daysLeftNote", { days: left, more: PRICES.seasonPass.days }) : undefined}
              action={current === "pro" ? undefined : <Button variant={current === "free" ? "primary" : "secondary"} loading={busy(BILLING.SEASON_PASS)} onClick={() => buy(BILLING.SEASON_PASS)}>{current === "season" ? t("plans.extend") : t("plans.getSeason")}</Button>}
            />
            <PlanCard
              title={t("plans.pro")}
              price={t("plans.perMonth", { price: money(PRICES.proMonthly.amount) })}
              cadence={t("plans.orYear", { price: money(PRICES.proAnnual.amount) })}
              features={features("pro")}
              current={current === "pro"}
              note={current === "pro" ? t("plans.billedAs", { name: billing.subscriptionName ?? "" }) : undefined}
              action={
                current === "pro" ? (
                  <Button tone="critical" variant="plain" loading={fetcher.state !== "idle" && fetcher.formData?.get("intent") === "cancel"} onClick={() => fetcher.submit({ intent: "cancel" }, { method: "post" })}>{t("plans.cancel")}</Button>
                ) : (
                  <BlockStack gap="200">
                    <Button variant="primary" loading={busy(BILLING.PRO_MONTHLY)} onClick={() => buy(BILLING.PRO_MONTHLY)}>{t("plans.monthly")}</Button>
                    <Button loading={busy(BILLING.PRO_ANNUAL)} onClick={() => buy(BILLING.PRO_ANNUAL)}>{t("plans.yearly")}</Button>
                  </BlockStack>
                )
              }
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

function PlanCard(props: { title: string; price: string; cadence?: string; features: string[]; current: boolean; note?: string; action?: React.ReactNode }) {
  const { t } = useI18n();
  return (
    <Card>
      <BlockStack gap="300">
        <Text as="h2" variant="headingMd">
          {props.title} {props.current && <Badge tone="success">{t("plans.current")}</Badge>}
        </Text>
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
