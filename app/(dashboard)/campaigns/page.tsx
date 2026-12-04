import { Megaphone } from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { db } from "@/lib/db";
import { CreateCampaignForm } from "@/components/CreateCampaignForm";
import { SendCampaignButton } from "@/components/SendCampaignButton";
import { TestSendForm } from "@/components/TestSendForm";
import { DeleteCampaignButton } from "@/components/DeleteCampaignButton";
import { FollowUpButton } from "@/components/FollowUpButton";

const STATUS_BADGE: Record<string, string> = {
  DRAFT: "mf-badge-neutral",
  SCHEDULED: "mf-badge-info",
  SENDING: "mf-badge-warning",
  SENT: "mf-badge-success",
  PAUSED: "mf-badge-error",
};

export default async function CampaignsPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;

  const [campaigns, templates, segments, statusCounts] = await Promise.all([
    db.campaign.findMany({
      where: { workspaceId: workspace.id },
      orderBy: { createdAt: "desc" },
      include: { template: true, _count: { select: { recipients: true } } },
    }),
    db.emailTemplate.findMany({ where: { workspaceId: workspace.id }, select: { id: true, name: true } }),
    db.segment.findMany({ where: { workspaceId: workspace.id }, select: { id: true, name: true } }),
    db.campaignRecipient.groupBy({
      by: ["campaignId", "status"],
      where: { campaign: { workspaceId: workspace.id } },
      _count: true,
    }),
  ]);

  // campaignId -> status -> count, so each row can show sent/clicked/bounced without an N+1 query.
  const statsByCampaign = new Map<string, Record<string, number>>();
  for (const row of statusCounts) {
    const byStatus = statsByCampaign.get(row.campaignId) ?? {};
    byStatus[row.status] = row._count;
    statsByCampaign.set(row.campaignId, byStatus);
  }

  return (
    <div>
      <h1 className="mb-6 flex items-center gap-2 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>
        <Megaphone size={20} strokeWidth={2} style={{ color: "var(--color-accent)" }} />
        Campaigns
      </h1>

      <div className="mf-card mb-6 max-w-xl p-4">
        <CreateCampaignForm templates={templates} segments={segments} />
      </div>

      <div className="flex flex-col gap-2">
        {campaigns.map((c) => {
          const stats = statsByCampaign.get(c.id) ?? {};
          const clicked = stats.CLICKED ?? 0;
          const bounced = stats.BOUNCED ?? 0;
          const sent = c._count.recipients - (stats.PENDING ?? 0);
          const nonClickers = c._count.recipients - clicked - bounced;

          return (
            <div key={c.id} className="mf-card flex flex-col gap-2 p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <div className="font-medium" style={{ color: "var(--color-ink)" }}>{c.name}</div>
                  <div className="mt-0.5 text-xs" style={{ color: "var(--color-ink-muted)" }}>
                    Template: {c.template.name} · {c._count.recipients} recipient(s)
                    {c.dailySendLimit && ` · capped at ${c.dailySendLimit}/day`}
                    {c.scheduledAt && ` · scheduled ${c.scheduledAt.toLocaleString()}`}
                    {c.followUpOfId && " · follow-up"}
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <TestSendForm campaignId={c.id} />
                  <span className={`mf-badge ${STATUS_BADGE[c.status]}`}>{c.status}</span>
                  {(c.status === "DRAFT" || c.status === "SCHEDULED") && <SendCampaignButton campaignId={c.id} />}
                  {c.status === "SENT" && <FollowUpButton campaignId={c.id} nonClickerCount={nonClickers} />}
                  {c.status !== "SENDING" && <DeleteCampaignButton campaignId={c.id} campaignName={c.name} />}
                </div>
              </div>
              {(c.status === "SENDING" || c.status === "SENT") && (
                <div className="flex gap-4 border-t pt-2 text-xs" style={{ borderColor: "var(--color-border)", color: "var(--color-ink-muted)" }}>
                  <span>Sent: <strong style={{ color: "var(--color-ink)" }}>{sent}</strong></span>
                  <span>Clicked: <strong style={{ color: "var(--color-ink)" }}>{clicked}</strong></span>
                  <span>Bounced: <strong style={{ color: "var(--color-ink)" }}>{bounced}</strong></span>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {campaigns.length === 0 && (
        <p className="mf-card p-8 text-center text-sm" style={{ color: "var(--color-ink-faint)" }}>No campaigns yet.</p>
      )}
    </div>
  );
}
