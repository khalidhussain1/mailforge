import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Mail, Phone, Tag, Clock, Megaphone, Workflow, Building2 } from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { db } from "@/lib/db";
import { EVENT_LABEL } from "@/lib/events/labels";
import { CompanyPicker } from "@/components/CompanyPicker";
import { ContactStatusButton } from "@/components/ContactStatusButton";

const STATUS_BADGE: Record<string, string> = {
  SUBSCRIBED: "mf-badge-success",
  UNCONFIRMED: "mf-badge-warning",
  UNSUBSCRIBED: "mf-badge-neutral",
  BOUNCED: "mf-badge-error",
  COMPLAINED: "mf-badge-error",
};

export default async function ContactDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;
  const { id } = await params;

  const contact = await db.contact.findFirst({
    where: { id, workspaceId: workspace.id },
    include: { tags: { include: { tag: true } } },
  });
  if (!contact) notFound();

  const [events, campaignRecipients, automationRuns, companies] = await Promise.all([
    db.event.findMany({ where: { contactId: contact.id }, orderBy: { createdAt: "desc" }, take: 50 }),
    db.campaignRecipient.findMany({
      where: { contactId: contact.id },
      include: { campaign: { select: { name: true } } },
      orderBy: { sentAt: "desc" },
    }),
    db.automationRun.findMany({
      where: { contactId: contact.id },
      include: { automation: { select: { name: true } } },
      orderBy: { startedAt: "desc" },
    }),
    db.company.findMany({ where: { workspaceId: workspace.id }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  const attributes = (contact.attributes as Record<string, unknown>) ?? {};

  return (
    <div>
      <Link href="/contacts" className="mb-4 flex items-center gap-1.5 text-sm" style={{ color: "var(--color-ink-muted)" }}>
        <ArrowLeft size={14} /> Back to contacts
      </Link>

      <div className="mb-6 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold" style={{ color: "var(--color-ink)" }}>
            {[contact.firstName, contact.lastName].filter(Boolean).join(" ") || contact.email}
          </h1>
          <div className="mt-1 flex items-center gap-1.5 text-sm" style={{ color: "var(--color-ink-muted)" }}>
            <Mail size={13} /> {contact.email}
          </div>
          {contact.phone && (
            <div className="mt-0.5 flex items-center gap-1.5 text-sm" style={{ color: "var(--color-ink-muted)" }}>
              <Phone size={13} /> {contact.phone}
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          <span className={`mf-badge ${STATUS_BADGE[contact.status]}`}>{contact.status}</span>
          <ContactStatusButton contactId={contact.id} status={contact.status} />
        </div>
      </div>

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="mf-card p-4 lg:col-span-1">
          <h2 className="mb-2 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>Details</h2>
          <dl className="flex flex-col gap-2 text-xs">
            <div>
              <dt style={{ color: "var(--color-ink-faint)" }}>Added</dt>
              <dd style={{ color: "var(--color-ink)" }}>{contact.createdAt.toLocaleString()}</dd>
            </div>
            <div>
              <dt style={{ color: "var(--color-ink-faint)" }}>Source</dt>
              <dd style={{ color: "var(--color-ink)" }}>{contact.source ?? "—"}</dd>
            </div>
            <div>
              <dt className="mb-1 flex items-center gap-1" style={{ color: "var(--color-ink-faint)" }}><Building2 size={11} /> Company</dt>
              <dd><CompanyPicker contactId={contact.id} companies={companies} currentCompanyId={contact.companyId} /></dd>
            </div>
            <div>
              <dt className="mb-1 flex items-center gap-1" style={{ color: "var(--color-ink-faint)" }}><Tag size={11} /> Tags</dt>
              <dd className="flex flex-wrap gap-1">
                {contact.tags.length > 0
                  ? contact.tags.map((t) => <span key={t.tagId} className="mf-badge mf-badge-neutral">{t.tag.name}</span>)
                  : <span style={{ color: "var(--color-ink-faint)" }}>None</span>}
              </dd>
            </div>
            {Object.keys(attributes).length > 0 && (
              <div>
                <dt className="mb-1" style={{ color: "var(--color-ink-faint)" }}>Custom attributes</dt>
                <dd className="flex flex-col gap-0.5">
                  {Object.entries(attributes).map(([k, v]) => (
                    <span key={k} style={{ color: "var(--color-ink)" }}>{k}: {String(v)}</span>
                  ))}
                </dd>
              </div>
            )}
          </dl>
        </div>

        <div className="mf-card p-4 lg:col-span-2">
          <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>
            <Clock size={14} /> Activity timeline
          </h2>
          {events.length === 0 ? (
            <p className="text-xs" style={{ color: "var(--color-ink-faint)" }}>No activity recorded yet.</p>
          ) : (
            <div className="flex flex-col divide-y" style={{ borderColor: "var(--color-border)" }}>
              {events.map((e) => (
                <div key={e.id} className="flex items-center justify-between py-2 text-xs">
                  <span style={{ color: "var(--color-ink)" }}>{EVENT_LABEL[e.type] ?? e.type}</span>
                  <span style={{ color: "var(--color-ink-faint)" }}>{e.createdAt.toLocaleString()}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="mf-card p-4">
          <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>
            <Megaphone size={14} /> Campaigns received
          </h2>
          {campaignRecipients.length === 0 ? (
            <p className="text-xs" style={{ color: "var(--color-ink-faint)" }}>None yet.</p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {campaignRecipients.map((r) => (
                <div key={r.id} className="flex items-center justify-between text-xs">
                  <span style={{ color: "var(--color-ink)" }}>{r.campaign.name}</span>
                  <span style={{ color: "var(--color-ink-faint)" }}>
                    {r.status}{r.openedAt ? " · opened" : ""}{r.clickedAt ? " · clicked" : ""}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="mf-card p-4">
          <h2 className="mb-2 flex items-center gap-1.5 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>
            <Workflow size={14} /> Automation enrollment
          </h2>
          {automationRuns.length === 0 ? (
            <p className="text-xs" style={{ color: "var(--color-ink-faint)" }}>None yet.</p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {automationRuns.map((r) => (
                <div key={r.id} className="flex items-center justify-between text-xs">
                  <span style={{ color: "var(--color-ink)" }}>{r.automation.name}</span>
                  <span style={{ color: "var(--color-ink-faint)" }}>
                    {r.status}{r.status === "WAITING" && r.resumeAt ? ` until ${r.resumeAt.toLocaleString()}` : ""}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
