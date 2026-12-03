import Link from "next/link";
import {
  Users,
  UserCheck,
  Send,
  Radio,
  CheckCircle2,
  Eye,
  MousePointerClick,
  AlertTriangle,
  Plus,
  Workflow,
  Clock,
  ShieldCheck,
  Megaphone,
  LayoutTemplate,
} from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { db } from "@/lib/db";
import {
  RANGE_LABELS,
  getCampaignPerformance,
  getDashboardMetrics,
  getSendingActivity,
  resolveRange,
  type RangeKey,
} from "@/lib/dashboard/metrics";
import { StatCard } from "@/components/StatCard";
import { SendingActivityChart } from "@/components/charts/SendingActivityChart";
import { CampaignPerformanceChart } from "@/components/charts/CampaignPerformanceChart";

const STATUS_COLORS: Record<string, string> = {
  DRAFT: "mf-badge-neutral",
  SCHEDULED: "mf-badge-info",
  SENDING: "mf-badge-warning",
  SENT: "mf-badge-success",
  PAUSED: "mf-badge-error",
};

const EVENT_LABELS: Record<string, string> = {
  EMAIL_SENT: "Email sent",
  EMAIL_OPENED: "Email opened",
  EMAIL_CLICKED: "Link clicked",
  EMAIL_BOUNCED: "Email bounced",
  EMAIL_COMPLAINED: "Marked as spam",
  UNSUBSCRIBED: "Unsubscribed",
  SUBSCRIBED: "Subscribed",
  PAGE_VISIT: "Page visit",
  PURCHASE: "Purchase",
  CUSTOM: "Custom event",
};

function timeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;

  const { range } = await searchParams;
  const { key, from, to } = resolveRange(range);

  const [metrics, sendingActivity, campaignPerformance, recentCampaigns, scheduledCampaigns, recentEvents, automations] =
    await Promise.all([
      getDashboardMetrics(workspace.id, from, to),
      getSendingActivity(workspace.id, from, to),
      getCampaignPerformance(workspace.id, from, to),
      db.campaign.findMany({ where: { workspaceId: workspace.id }, orderBy: { createdAt: "desc" }, take: 5 }),
      db.campaign.findMany({
        where: { workspaceId: workspace.id, status: "SCHEDULED" },
        orderBy: { scheduledAt: "asc" },
        take: 5,
      }),
      db.event.findMany({
        where: { workspaceId: workspace.id },
        orderBy: { createdAt: "desc" },
        take: 8,
        include: { contact: { select: { email: true } } },
      }),
      db.automation.findMany({
        where: { workspaceId: workspace.id },
        include: { runs: { select: { status: true } } },
      }),
    ]);

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-xl font-semibold" style={{ color: "var(--color-ink)" }}>Dashboard</h1>
        <div className="flex gap-1 rounded-lg border p-1" style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}>
          {(Object.keys(RANGE_LABELS) as RangeKey[]).map((r) => (
            <Link
              key={r}
              href={`/?range=${r}`}
              className="rounded-md px-2.5 py-1 text-xs font-medium"
              style={
                r === key
                  ? { background: "var(--color-accent)", color: "white" }
                  : { color: "var(--color-ink-muted)" }
              }
            >
              {RANGE_LABELS[r]}
            </Link>
          ))}
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Total Contacts" value={String(metrics.totalContacts)} icon={Users} />
        <StatCard label="Active Subscribers" value={String(metrics.activeSubscribers)} icon={UserCheck} tone="success" />
        <StatCard label="Emails Sent" value={String(metrics.emailsSent)} icon={Send} />
        <StatCard label="Campaigns Running" value={String(metrics.campaignsRunning)} icon={Radio} tone="warning" />
        <StatCard label="Delivery Rate" value={`${metrics.deliveryRate}%`} icon={CheckCircle2} tone="success" />
        <StatCard label="Open Rate" value={`${metrics.openRate}%`} icon={Eye} />
        <StatCard label="Click Rate" value={`${metrics.clickRate}%`} icon={MousePointerClick} tone="success" />
        <StatCard label="Bounce Rate" value={`${metrics.bounceRate}%`} icon={AlertTriangle} tone={metrics.bounceRate > 5 ? "error" : "default"} />
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="mf-card p-4">
          <h2 className="mb-2 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>Email sending activity</h2>
          <SendingActivityChart data={sendingActivity} />
        </div>
        <div className="mf-card p-4">
          <h2 className="mb-2 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>Campaign performance</h2>
          {campaignPerformance.length > 0 ? (
            <CampaignPerformanceChart data={campaignPerformance} />
          ) : (
            <div className="flex h-[220px] items-center justify-center text-sm" style={{ color: "var(--color-ink-faint)" }}>
              No sent campaigns in this period yet.
            </div>
          )}
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="mf-card p-4 lg:col-span-2">
          <h2 className="mb-2 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>Recent campaigns</h2>
          <table className="mf-table">
            <thead>
              <tr><th>Name</th><th>Status</th><th>Created</th></tr>
            </thead>
            <tbody>
              {recentCampaigns.map((c) => (
                <tr key={c.id}>
                  <td style={{ color: "var(--color-ink)" }}>{c.name}</td>
                  <td><span className={`mf-badge ${STATUS_COLORS[c.status]}`}>{c.status}</span></td>
                  <td style={{ color: "var(--color-ink-muted)" }}>{timeAgo(c.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {recentCampaigns.length === 0 && (
            <p className="py-6 text-center text-sm" style={{ color: "var(--color-ink-faint)" }}>No campaigns yet.</p>
          )}
        </div>

        <div className="mf-card p-4">
          <h2 className="mb-3 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>Quick actions</h2>
          <div className="flex flex-col gap-2">
            <Link href="/contacts" className="mf-btn mf-btn-secondary justify-start"><Plus size={14} /> Add contact</Link>
            <Link href="/templates" className="mf-btn mf-btn-secondary justify-start"><LayoutTemplate size={14} /> New template</Link>
            <Link href="/campaigns" className="mf-btn mf-btn-secondary justify-start"><Megaphone size={14} /> New campaign</Link>
            <Link href="/automations" className="mf-btn mf-btn-secondary justify-start"><Workflow size={14} /> New automation</Link>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="mf-card p-4">
          <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>
            <Clock size={14} /> Upcoming scheduled
          </h2>
          {scheduledCampaigns.map((c) => (
            <div key={c.id} className="flex items-center justify-between py-1.5 text-xs">
              <span style={{ color: "var(--color-ink)" }}>{c.name}</span>
              <span style={{ color: "var(--color-ink-muted)" }}>{c.scheduledAt?.toLocaleString()}</span>
            </div>
          ))}
          {scheduledCampaigns.length === 0 && (
            <p className="py-4 text-center text-xs" style={{ color: "var(--color-ink-faint)" }}>Nothing scheduled.</p>
          )}
        </div>

        <div className="mf-card p-4">
          <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>
            <Workflow size={14} /> Automation performance
          </h2>
          {automations.map((a) => {
            const running = a.runs.filter((r) => r.status === "RUNNING").length;
            const waiting = a.runs.filter((r) => r.status === "WAITING").length;
            const completed = a.runs.filter((r) => r.status === "COMPLETED").length;
            return (
              <div key={a.id} className="py-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span style={{ color: "var(--color-ink)" }}>{a.name}</span>
                  <span style={{ color: "var(--color-ink-muted)" }}>{a.runs.length} enrolled</span>
                </div>
                <div className="mt-0.5 flex gap-2" style={{ color: "var(--color-ink-faint)" }}>
                  <span>{completed} done</span>
                  <span>{running} running</span>
                  <span>{waiting} waiting</span>
                </div>
              </div>
            );
          })}
          {automations.length === 0 && (
            <p className="py-4 text-center text-xs" style={{ color: "var(--color-ink-faint)" }}>No automations yet.</p>
          )}
        </div>

        <div className="mf-card p-4">
          <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>
            <ShieldCheck size={14} /> Deliverability
            <Link href="/deliverability" className="ml-auto text-xs font-normal" style={{ color: "var(--color-accent)" }}>
              Full report →
            </Link>
          </h2>
          {metrics.bounceCount === 0 && metrics.complaintCount === 0 ? (
            <p className="text-xs" style={{ color: "var(--color-success)" }}>No bounces or spam complaints in this period.</p>
          ) : (
            <div className="flex flex-col gap-1 text-xs">
              {metrics.bounceCount > 0 && (
                <span style={{ color: "var(--color-warning)" }}>{metrics.bounceCount} bounce(s) in this period</span>
              )}
              {metrics.complaintCount > 0 && (
                <span style={{ color: "var(--color-error)" }}>{metrics.complaintCount} spam complaint(s) in this period</span>
              )}
            </div>
          )}
          <h3 className="mb-1.5 mt-4 text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-ink-faint)" }}>
            Recent activity
          </h3>
          <div className="flex flex-col gap-1.5">
            {recentEvents.map((e) => (
              <div key={e.id} className="flex items-center justify-between text-xs">
                <span style={{ color: "var(--color-ink)" }}>
                  {EVENT_LABELS[e.type] ?? e.type} <span style={{ color: "var(--color-ink-faint)" }}>· {e.contact.email}</span>
                </span>
                <span style={{ color: "var(--color-ink-faint)" }}>{timeAgo(e.createdAt)}</span>
              </div>
            ))}
            {recentEvents.length === 0 && <p className="text-xs" style={{ color: "var(--color-ink-faint)" }}>No activity yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
