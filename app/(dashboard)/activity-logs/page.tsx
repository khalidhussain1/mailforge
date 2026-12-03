import Link from "next/link";
import { ScrollText } from "lucide-react";
import type { EventType } from "@prisma/client";
import { getCurrentWorkspace } from "@/lib/auth";
import { db } from "@/lib/db";
import { EVENT_LABEL } from "@/lib/events/labels";

const PAGE_SIZE = 50;
const EVENT_TYPES = Object.keys(EVENT_LABEL) as EventType[];

export default async function ActivityLogsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string; type?: string }>;
}) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;

  const { page: pageParam, type: typeParam } = await searchParams;
  const page = Math.max(1, Number(pageParam ?? "1"));
  const type = EVENT_TYPES.includes(typeParam as EventType) ? (typeParam as EventType) : undefined;

  const where = { workspaceId: workspace.id, ...(type ? { type } : {}) };

  const [events, total] = await Promise.all([
    db.event.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { contact: { select: { id: true, email: true } } },
    }),
    db.event.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div>
      <h1 className="mb-2 flex items-center gap-2 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>
        <ScrollText size={20} strokeWidth={2} style={{ color: "var(--color-accent)" }} />
        Activity Logs
      </h1>
      <p className="mb-4 max-w-2xl text-sm" style={{ color: "var(--color-ink-muted)" }}>
        Every tracked event across your contacts — sends, opens, clicks, subscribes, and custom events from the
        Events API — in one chronological feed.
      </p>

      <div className="mb-4 flex flex-wrap gap-1.5">
        <Link
          href="/activity-logs"
          className="mf-badge"
          style={!type ? { background: "var(--color-accent)", color: "white" } : undefined}
        >
          All
        </Link>
        {EVENT_TYPES.map((t) => (
          <Link
            key={t}
            href={`/activity-logs?type=${t}`}
            className="mf-badge"
            style={type === t ? { background: "var(--color-accent)", color: "white" } : undefined}
          >
            {EVENT_LABEL[t]}
          </Link>
        ))}
      </div>

      <div className="mf-card overflow-hidden">
        <table className="mf-table">
          <thead>
            <tr>
              <th>Event</th>
              <th>Contact</th>
              <th>When</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id}>
                <td style={{ color: "var(--color-ink)" }}>{EVENT_LABEL[e.type] ?? e.type}</td>
                <td>
                  <Link href={`/contacts/${e.contact.id}`} style={{ color: "var(--color-accent)" }} className="hover:underline">
                    {e.contact.email}
                  </Link>
                </td>
                <td style={{ color: "var(--color-ink-muted)" }}>{e.createdAt.toLocaleString()}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {events.length === 0 && (
          <p className="p-8 text-center text-sm" style={{ color: "var(--color-ink-faint)" }}>No activity recorded yet.</p>
        )}
      </div>

      {totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between text-xs" style={{ color: "var(--color-ink-muted)" }}>
          <span>Page {page} of {totalPages} · {total} total</span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={`/activity-logs?page=${page - 1}${type ? `&type=${type}` : ""}`} className="mf-btn mf-btn-secondary">
                Previous
              </Link>
            )}
            {page < totalPages && (
              <Link href={`/activity-logs?page=${page + 1}${type ? `&type=${type}` : ""}`} className="mf-btn mf-btn-secondary">
                Next
              </Link>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
