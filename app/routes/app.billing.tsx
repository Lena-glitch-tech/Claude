import type { ActionFunctionArgs, LoaderFunctionArgs } from "@remix-run/node";
import { useFetcher, useLoaderData } from "@remix-run/react";
import { Badge, Banner, BlockStack, Box, Button, Card, InlineGrid, Layout, List, Page, Text } from "@shopify/polaris";
import { BILLING, daysLeft, PLANS, PRICES } from "@festoon/core";
import { authenticate, isTestBilling } from "../shopify.server";
import { getBilling } from "../lib/billing.server";
import { publish } from "../lib/publish.server";

type PlanName = (typeof BILLING)[keyof typeof BILLING];
const PLAN_NAMES = Object.values(BILLING) as string[];

function returnUrl(shop: string) {
  const store = shop.replace(/\.myshopify\.com$/, "");
  const handle = process.env.SHOPIFY_APP_HANDLE || "festoon";
  return `https://admin.shopify.com/store/${store}/apps/${handle}/app/billing?confirmed=1`;
}

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { admin, session } = await authenticate.admin(request);
  const billing = await getBilling(admin);
  const confirmed = new URL(request.url).searchParams.get("confirmed") === "1";
  // Returning from the charge approval page: push the new entitlements to the storefront.
  if (confirmed) await publish(admin, session.shop).catch((e) => console.warn("[festoon] publish after billing failed", e));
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

const FEATURES = {
  free: ["1 decoration pack", "Flat and Doodle styles", "Falling particles, header decor and corners", "“Decorations by Festoon” credit"],
  season: ["Every style and element, 60 days", "Sale ribbons, countdowns and product badges", "Calendar scheduling and “queue my year”", "Your own images", "Hide the credit", "One-time charge — no subscription"],
  pro: ["Everything in the Season Pass, all year", "Geo-targeting by country", "Up to 50 live packs", "7-day free trial"],
};

export default function Billing() {
  const { billing, daysLeft: left, confirmed, test } = useLoaderData<typeof loader>();
  const fetcher = useFetcher();
  const busy = (plan: string) => fetcher.state !== "idle" && fetcher.formData?.get("plan") === plan;
  const buy = (plan: string) => fetcher.submit({ intent: "subscribe", plan }, { method: "post" });
  const current = billing.plan;

  return (
    <Page title="Plans" backAction={{ url: "/app" }}>
      <Layout>
        {confirmed && (
          <Layout.Section>
            <Banner tone={current === "free" ? "warning" : "success"}>
              {current === "free" ? "The charge wasn't approved, so you're still on the Free plan." : `Thanks! ${PLANS[current].label} is active and your storefront has been updated.`}
            </Banner>
          </Layout.Section>
        )}
        {test && (
          <Layout.Section>
            <Banner tone="info">Development store: charges are created as test charges and you won't be billed.</Banner>
          </Layout.Section>
        )}
        <Layout.Section>
          <InlineGrid columns={{ xs: 1, md: 3 }} gap="400">
            <PlanCard title="Free" price="$0" features={FEATURES.free} current={current === "free"} />
            <PlanCard
              title="Season Pass"
              price={`$${PRICES.seasonPass.amount}`}
              cadence={`one-time · ${PRICES.seasonPass.days} days`}
              features={FEATURES.season}
              current={current === "season"}
              note={current === "season" && left !== null ? `${left} days left. Buying again adds another ${PRICES.seasonPass.days} days.` : undefined}
              action={current === "pro" ? undefined : <Button variant={current === "free" ? "primary" : "secondary"} loading={busy(BILLING.SEASON_PASS)} onClick={() => buy(BILLING.SEASON_PASS)}>{current === "season" ? "Extend 60 days" : "Get the Season Pass"}</Button>}
            />
            <PlanCard
              title="Pro"
              price={`$${PRICES.proMonthly.amount}/mo`}
              cadence={`or $${PRICES.proAnnual.amount}/yr`}
              features={FEATURES.pro}
              current={current === "pro"}
              note={current === "pro" ? `Billed as ${billing.subscriptionName}.` : undefined}
              action={
                current === "pro" ? (
                  <Button tone="critical" variant="plain" loading={fetcher.state !== "idle" && fetcher.formData?.get("intent") === "cancel"} onClick={() => fetcher.submit({ intent: "cancel" }, { method: "post" })}>Cancel subscription</Button>
                ) : (
                  <BlockStack gap="200">
                    <Button variant="primary" loading={busy(BILLING.PRO_MONTHLY)} onClick={() => buy(BILLING.PRO_MONTHLY)}>Start monthly trial</Button>
                    <Button loading={busy(BILLING.PRO_ANNUAL)} onClick={() => buy(BILLING.PRO_ANNUAL)}>Yearly — save 35%</Button>
                  </BlockStack>
                )
              }
            />
          </InlineGrid>
        </Layout.Section>
        <Layout.Section>
          <Text as="p" tone="subdued">
            All charges are billed by Shopify on your regular invoice. When a Season Pass ends, your store keeps one Flat or Doodle pack running on the Free plan — nothing breaks.
          </Text>
        </Layout.Section>
      </Layout>
    </Page>
  );
}

function PlanCard(props: { title: string; price: string; cadence?: string; features: string[]; current: boolean; note?: string; action?: React.ReactNode }) {
  return (
    <Card>
      <BlockStack gap="300">
        <Text as="h2" variant="headingMd">
          {props.title} {props.current && <Badge tone="success">Current</Badge>}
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
