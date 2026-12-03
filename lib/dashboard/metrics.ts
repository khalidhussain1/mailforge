import { db } from "@/lib/db";

export type RangeKey = "today" | "7d" | "30d" | "90d";

export const RANGE_LABELS: Record<RangeKey, string> = {
  today: "Today",
  "7d": "Last 7 Days",
  "30d": "Last 30 Days",
  "90d": "Last 90 Days",
};

export function resolveRange(range: string | undefined): { key: RangeKey; from: Date; to: Date } {
  const key: RangeKey = range === "today" || range === "7d" || range === "90d" ? range : "30d";
  const to = new Date();
  const from = new Date();
  if (key === "today") from.setHours(0, 0, 0, 0);
  else if (key === "7d") from.setTime(to.getTime() - 7 * 86_400_000);
  else if (key === "30d") from.setTime(to.getTime() - 30 * 86_400_000);
  else if (key === "90d") from.setTime(to.getTime() - 90 * 86_400_000);
  return { key, from, to };
}

export interface DashboardMetrics {
  totalContacts: number;
  activeSubscribers: number;
  emailsSent: number;
  campaignsRunning: number;
  deliveryRate: number;
  openRate: number;
  clickRate: number;
  bounceRate: number;
  bounceCount: number;
  complaintCount: number;
}

export async function getDashboardMetrics(workspaceId: string, from: Date, to: Date): Promise<DashboardMetrics> {
  const [totalContacts, activeSubscribers, campaignsRunning, emailsSent, recipients, complaintCount] =
    await Promise.all([
      db.contact.count({ where: { workspaceId } }),
      db.contact.count({ where: { workspaceId, status: "SUBSCRIBED" } }),
      db.campaign.count({ where: { workspaceId, status: "SENDING" } }),
      db.event.count({ where: { workspaceId, type: "EMAIL_SENT", createdAt: { gte: from, lte: to } } }),
      db.campaignRecipient.findMany({
        where: {
          campaign: { workspaceId },
          status: { not: "PENDING" },
          sentAt: { gte: from, lte: to },
        },
        select: { status: true, openedAt: true, clickedAt: true },
      }),
      db.event.count({ where: { workspaceId, type: "EMAIL_COMPLAINED", createdAt: { gte: from, lte: to } } }),
    ]);

  const attempted = recipients.length;
  const bounceCount = recipients.filter((r) => r.status === "BOUNCED").length;
  const delivered = attempted - bounceCount - recipients.filter((r) => r.status === "FAILED").length;
  const opened = recipients.filter((r) => r.openedAt !== null).length;
  const clicked = recipients.filter((r) => r.clickedAt !== null).length;

  const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 1000) / 10 : 0);

  return {
    totalContacts,
    activeSubscribers,
    emailsSent,
    campaignsRunning,
    deliveryRate: pct(delivered, attempted),
    openRate: pct(opened, attempted),
    clickRate: pct(clicked, attempted),
    bounceRate: pct(bounceCount, attempted),
    bounceCount,
    complaintCount,
  };
}

export interface SendingActivityPoint {
  date: string;
  sent: number;
}

/** Daily count of EMAIL_SENT events across the range, for the activity chart. */
export async function getSendingActivity(workspaceId: string, from: Date, to: Date): Promise<SendingActivityPoint[]> {
  const events = await db.event.findMany({
    where: { workspaceId, type: "EMAIL_SENT", createdAt: { gte: from, lte: to } },
    select: { createdAt: true },
  });
  const counts = new Map<string, number>();
  for (const e of events) {
    const day = e.createdAt.toISOString().slice(0, 10);
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }
  const points: SendingActivityPoint[] = [];
  const cursor = new Date(from);
  cursor.setHours(0, 0, 0, 0);
  while (cursor <= to) {
    const key = cursor.toISOString().slice(0, 10);
    points.push({ date: key.slice(5), sent: counts.get(key) ?? 0 });
    cursor.setDate(cursor.getDate() + 1);
  }
  return points;
}

export interface GrowthPoint {
  date: string;
  newContacts: number;
  cumulative: number;
}

/** Daily new-contact count plus a running cumulative total, for the audience growth chart. */
export async function getAudienceGrowth(workspaceId: string, from: Date, to: Date): Promise<GrowthPoint[]> {
  const rangeStart = new Date(from);
  rangeStart.setHours(0, 0, 0, 0);

  const [baseline, contacts] = await Promise.all([
    db.contact.count({ where: { workspaceId, createdAt: { lt: rangeStart } } }),
    db.contact.findMany({ where: { workspaceId, createdAt: { gte: rangeStart, lte: to } }, select: { createdAt: true } }),
  ]);

  const counts = new Map<string, number>();
  for (const c of contacts) {
    const day = c.createdAt.toISOString().slice(0, 10);
    counts.set(day, (counts.get(day) ?? 0) + 1);
  }

  const points: GrowthPoint[] = [];
  let cumulative = baseline;
  const cursor = new Date(rangeStart);
  while (cursor <= to) {
    const key = cursor.toISOString().slice(0, 10);
    const newContacts = counts.get(key) ?? 0;
    cumulative += newContacts;
    points.push({ date: key.slice(5), newContacts, cumulative });
    cursor.setDate(cursor.getDate() + 1);
  }
  return points;
}

export interface SourceBreakdownPoint {
  source: string;
  count: number;
}

const SOURCE_LABELS: Record<string, string> = {
  csv_import: "CSV import",
  public_form: "Public signup form",
};

/** All-time breakdown of how contacts entered the list — useful once there's more than one source. */
export async function getSourceBreakdown(workspaceId: string): Promise<SourceBreakdownPoint[]> {
  const rows = await db.contact.groupBy({ by: ["source"], where: { workspaceId }, _count: { _all: true } });
  return rows
    .map((r) => ({ source: SOURCE_LABELS[r.source ?? ""] ?? "Manually added", count: r._count._all }))
    .sort((a, b) => b.count - a.count);
}

export interface CampaignPerformancePoint {
  name: string;
  openRate: number;
  clickRate: number;
}

export async function getCampaignPerformance(workspaceId: string, from: Date, to: Date): Promise<CampaignPerformancePoint[]> {
  const campaigns = await db.campaign.findMany({
    where: { workspaceId, status: "SENT", sentAt: { gte: from, lte: to } },
    orderBy: { sentAt: "desc" },
    take: 6,
    include: { recipients: { select: { status: true, openedAt: true, clickedAt: true } } },
  });
  const pct = (n: number, d: number) => (d > 0 ? Math.round((n / d) * 1000) / 10 : 0);
  return campaigns
    .map((c) => {
      const attempted = c.recipients.filter((r) => r.status !== "PENDING").length;
      const opened = c.recipients.filter((r) => r.openedAt !== null).length;
      const clicked = c.recipients.filter((r) => r.clickedAt !== null).length;
      return {
        name: c.name.length > 16 ? `${c.name.slice(0, 16)}…` : c.name,
        openRate: pct(opened, attempted),
        clickRate: pct(clicked, attempted),
      };
    })
    .reverse();
}
