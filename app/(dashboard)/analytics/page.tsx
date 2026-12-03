import { BarChart3 } from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { db } from "@/lib/db";

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 86_400_000);
}

export default async function AnalyticsPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;

  const campaigns = await db.campaign.findMany({
    where: { workspaceId: workspace.id, status: "SENT" },
    orderBy: { sentAt: "desc" },
    include: {
      _count: {
        select: { recipients: true },
      },
    },
  });

  const campaignStats = await Promise.all(
    campaigns.map(async (c) => {
      const [sent, opened, clicked, bounced] = await Promise.all([
        db.campaignRecipient.count({ where: { campaignId: c.id, status: { not: "PENDING" } } }),
        db.campaignRecipient.count({ where: { campaignId: c.id, openedAt: { not: null } } }),
        db.campaignRecipient.count({ where: { campaignId: c.id, clickedAt: { not: null } } }),
        db.campaignRecipient.count({ where: { campaignId: c.id, status: "BOUNCED" } }),
      ]);
      return { campaign: c, sent, opened, clicked, bounced };
    }),
  );

  const eventCounts = await db.event.groupBy({
    by: ["type"],
    where: { workspaceId: workspace.id, createdAt: { gte: daysAgo(30) } },
    _count: true,
  });
  const maxCount = Math.max(1, ...eventCounts.map((e) => e._count));

  return (
    <div>
      <h1 className="mb-6 flex items-center gap-2 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>
        <BarChart3 size={20} strokeWidth={2} style={{ color: "var(--color-accent)" }} />
        Analytics
      </h1>

      <h2 className="mb-2 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>Campaign performance</h2>
      <div className="mf-card mb-8 overflow-hidden">
        <table className="mf-table">
          <thead>
            <tr>
              <th>Campaign</th>
              <th>Sent</th>
              <th>Opened</th>
              <th>Clicked</th>
              <th>Bounced</th>
              <th>Open rate</th>
              <th>Click rate</th>
            </tr>
          </thead>
          <tbody>
            {campaignStats.map(({ campaign, sent, opened, clicked, bounced }) => (
              <tr key={campaign.id}>
                <td style={{ color: "var(--color-ink)" }}>{campaign.name}</td>
                <td style={{ color: "var(--color-ink-muted)" }}>{sent}</td>
                <td style={{ color: "var(--color-ink-muted)" }}>{opened}</td>
                <td style={{ color: "var(--color-ink-muted)" }}>{clicked}</td>
                <td style={{ color: "var(--color-ink-muted)" }}>{bounced}</td>
                <td style={{ color: "var(--color-ink-muted)" }}>{sent > 0 ? `${((opened / sent) * 100).toFixed(1)}%` : "-"}</td>
                <td style={{ color: "var(--color-ink-muted)" }}>{sent > 0 ? `${((clicked / sent) * 100).toFixed(1)}%` : "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {campaignStats.length === 0 && (
          <p className="p-8 text-center text-sm" style={{ color: "var(--color-ink-faint)" }}>No sent campaigns yet.</p>
        )}
      </div>

      <h2 className="mb-2 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>Behavior events, last 30 days</h2>
      <div className="mf-card p-4">
        <div className="flex flex-col gap-2">
          {eventCounts.map((e) => (
            <div key={e.type} className="flex items-center gap-2 text-sm">
              <div className="w-36 shrink-0 text-xs" style={{ color: "var(--color-ink-muted)" }}>{e.type}</div>
              <div className="h-2.5 flex-1 overflow-hidden rounded-full" style={{ background: "var(--color-canvas)" }}>
                <div
                  className="h-2.5 rounded-full"
                  style={{ width: `${(e._count / maxCount) * 100}%`, background: "var(--color-accent)" }}
                />
              </div>
              <div className="w-10 shrink-0 text-right text-xs" style={{ color: "var(--color-ink)" }}>{e._count}</div>
            </div>
          ))}
          {eventCounts.length === 0 && (
            <p className="text-sm" style={{ color: "var(--color-ink-faint)" }}>No events recorded yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}
