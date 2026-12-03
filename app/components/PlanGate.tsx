import { Badge, Banner } from "@shopify/polaris";
import type { PlanId } from "@festoon/core";

export function PlanBadge({ plan, daysLeft }: { plan: PlanId; daysLeft?: number | null }) {
  if (plan === "pro") return <Badge tone="success">Pro</Badge>;
  if (plan === "season") return <Badge tone="info">{`Season Pass${daysLeft != null ? ` · ${daysLeft} days left` : ""}`}</Badge>;
  return <Badge>Free</Badge>;
}

export function LockBadge() {
  return <Badge tone="attention" size="small">Paid</Badge>;
}

export function UpgradeBanner({ violations, title = "Some settings need a paid plan" }: { violations: string[]; title?: string }) {
  if (!violations.length) return null;
  return (
    <Banner tone="warning" title={title} action={{ content: "See plans", url: "/app/billing" }}>
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        {violations.slice(0, 6).map((v) => (
          <li key={v}>{v}</li>
        ))}
      </ul>
      <p>Until you upgrade, your storefront shows the closest free version.</p>
    </Banner>
  );
}
