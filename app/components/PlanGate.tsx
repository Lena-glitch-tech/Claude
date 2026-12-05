import { Badge, Banner } from "@shopify/polaris";
import type { PackElements, PlanId, PlanIssue, Style } from "@glintfox/core";
import { useI18n, type MsgKey } from "../i18n";

const PLAN_KEYS: Record<PlanId, MsgKey> = { free: "plans.free", season: "plans.season", pro: "plans.pro" };

export function PlanBadge({ plan, daysLeft }: { plan: PlanId; daysLeft?: number | null }) {
  const { t } = useI18n();
  if (plan === "pro") return <Badge tone="success">{t("plans.pro")}</Badge>;
  if (plan === "season") return <Badge tone="info">{daysLeft != null ? t("plans.badgeSeasonLeft", { days: daysLeft }) : t("plans.badgeSeason")}</Badge>;
  return <Badge>{t("plans.free")}</Badge>;
}

export function LockBadge() {
  const { t } = useI18n();
  return <Badge tone="attention" size="small">{t("common.paid")}</Badge>;
}

/** One plan issue (from core's planIssues) in the admin's language. */
export function useIssueText() {
  const { t, style } = useI18n();
  return ({ k, v = {} }: PlanIssue) => {
    if (k === "packs") return t("issue.packs", { ...v, plan: t(PLAN_KEYS[v.plan as PlanId] ?? "plans.free") });
    if (k === "style") return t("issue.style", { ...v, style: style(v.style as Style) });
    if (k === "element") return t("issue.element", { ...v, element: t(`el.${v.element as keyof PackElements}` as MsgKey) });
    return t(`issue.${k}` as MsgKey, v);
  };
}

export function UpgradeBanner({ issues, title }: { issues: PlanIssue[]; title?: string }) {
  const { t } = useI18n();
  const text = useIssueText();
  if (!issues.length) return null;
  const lines = [...new Set(issues.map(text))];
  return (
    <Banner tone="warning" title={title ?? t("upgrade.title")} action={{ content: t("common.seePlans"), url: "/app/billing" }}>
      <ul style={{ margin: 0, paddingLeft: 18 }}>
        {lines.slice(0, 6).map((v) => (
          <li key={v}>{v}</li>
        ))}
      </ul>
      <p>{t("upgrade.footer")}</p>
    </Banner>
  );
}
