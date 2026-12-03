import { Megaphone } from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { db } from "@/lib/db";
import { CreateCampaignForm } from "@/components/CreateCampaignForm";
import { SendCampaignButton } from "@/components/SendCampaignButton";
import { TestSendForm } from "@/components/TestSendForm";
import { DeleteCampaignButton } from "@/components/DeleteCampaignButton";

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

  const [campaigns, templates, segments] = await Promise.all([
    db.campaign.findMany({
      where: { workspaceId: workspace.id },
      orderBy: { createdAt: "desc" },
      include: { template: true, _count: { select: { recipients: true } } },
    }),
    db.emailTemplate.findMany({ where: { workspaceId: workspace.id }, select: { id: true, name: true } }),
    db.segment.findMany({ where: { workspaceId: workspace.id }, select: { id: true, name: true } }),
  ]);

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
        {campaigns.map((c) => (
          <div key={c.id} className="mf-card flex items-center justify-between gap-4 p-4">
            <div>
              <div className="font-medium" style={{ color: "var(--color-ink)" }}>{c.name}</div>
              <div className="mt-0.5 text-xs" style={{ color: "var(--color-ink-muted)" }}>
                Template: {c.template.name} · {c._count.recipients} recipient(s)
                {c.scheduledAt && ` · scheduled ${c.scheduledAt.toLocaleString()}`}
              </div>
            </div>
            <div className="flex items-center gap-3">
              <TestSendForm campaignId={c.id} />
              <span className={`mf-badge ${STATUS_BADGE[c.status]}`}>{c.status}</span>
              {(c.status === "DRAFT" || c.status === "SCHEDULED") && <SendCampaignButton campaignId={c.id} />}
              {c.status !== "SENDING" && <DeleteCampaignButton campaignId={c.id} campaignName={c.name} />}
            </div>
          </div>
        ))}
      </div>
      {campaigns.length === 0 && (
        <p className="mf-card p-8 text-center text-sm" style={{ color: "var(--color-ink-faint)" }}>No campaigns yet.</p>
      )}
    </div>
  );
}
