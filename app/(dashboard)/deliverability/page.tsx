import { ShieldCheck, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { db } from "@/lib/db";
import { checkDmarc, checkSpf, type DnsCheckResult } from "@/lib/deliverability/dnsCheck";
import { getBrevoAccountInfo } from "@/lib/deliverability/brevoAccount";
import { getSenderIdentity } from "@/lib/settings/senderIdentity";

function daysAgo(days: number): Date {
  return new Date(Date.now() - days * 86_400_000);
}

const FREE_MAILBOX_DOMAINS = new Set([
  "gmail.com",
  "outlook.com",
  "hotmail.com",
  "yahoo.com",
  "icloud.com",
  "aol.com",
  "live.com",
]);

function CheckRow({ label, found, record, note }: { label: string; found: boolean; record?: string; note?: string }) {
  return (
    <div className="flex items-start gap-3 py-2.5">
      {found ? (
        <CheckCircle2 size={16} style={{ color: "var(--color-success)" }} className="mt-0.5 shrink-0" />
      ) : (
        <XCircle size={16} style={{ color: "var(--color-error)" }} className="mt-0.5 shrink-0" />
      )}
      <div className="min-w-0">
        <div className="text-sm font-medium" style={{ color: "var(--color-ink)" }}>{label}</div>
        {record && <div className="mt-0.5 truncate font-mono text-xs" style={{ color: "var(--color-ink-muted)" }}>{record}</div>}
        {note && <div className="mt-0.5 text-xs" style={{ color: "var(--color-ink-muted)" }}>{note}</div>}
      </div>
    </div>
  );
}

export default async function DeliverabilityPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;

  const identity = await getSenderIdentity(workspace.id);
  const domain = identity.fromEmail.split("@")[1] ?? "";
  const isFreeMailbox = FREE_MAILBOX_DOMAINS.has(domain.toLowerCase());

  const [spf, dmarc, brevoAccount, suppressions, bounceEvents30d, complaintEvents30d] = await Promise.all([
    domain ? checkSpf(domain) : Promise.resolve<DnsCheckResult>({ found: false }),
    domain ? checkDmarc(domain) : Promise.resolve<DnsCheckResult>({ found: false }),
    getBrevoAccountInfo(),
    db.suppression.groupBy({ by: ["reason"], where: { workspaceId: workspace.id }, _count: true }),
    db.event.count({ where: { workspaceId: workspace.id, type: "EMAIL_BOUNCED", createdAt: { gte: daysAgo(30) } } }),
    db.event.count({ where: { workspaceId: workspace.id, type: "EMAIL_COMPLAINED", createdAt: { gte: daysAgo(30) } } }),
  ]);

  const suppressionCounts = Object.fromEntries(suppressions.map((s) => [s.reason, s._count]));

  return (
    <div>
      <h1 className="mb-6 flex items-center gap-2 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>
        <ShieldCheck size={20} strokeWidth={2} style={{ color: "var(--color-accent)" }} />
        Deliverability Center
      </h1>

      {isFreeMailbox && (
        <div className="mf-card mb-6 flex items-start gap-3 p-4" style={{ borderColor: "var(--color-warning)" }}>
          <AlertTriangle size={18} style={{ color: "var(--color-warning)" }} className="mt-0.5 shrink-0" />
          <div className="text-sm" style={{ color: "var(--color-ink)" }}>
            <strong>You&apos;re sending from a personal {domain} address</strong>, not a domain you control. The checks
            below reflect {domain}&apos;s own records (e.g. Google&apos;s), not something you can configure — they&apos;re shown
            for completeness, not as something actionable. Real control over SPF/DKIM/DMARC requires sending from a
            domain you own.
          </div>
        </div>
      )}

      <div className="mb-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="mf-card p-4">
          <h2 className="mb-1 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>Domain authentication — {domain || "(no FROM_EMAIL set)"}</h2>
          <p className="mb-2 text-xs" style={{ color: "var(--color-ink-faint)" }}>Live DNS lookups, checked just now.</p>
          <div className="divide-y" style={{ borderColor: "var(--color-border)" }}>
            <CheckRow label="SPF" found={spf.found} record={spf.record} />
            <CheckRow label="DMARC" found={dmarc.found} record={dmarc.record} />
            <CheckRow
              label="DKIM"
              found={false}
              note="Can't be auto-detected (requires knowing Brevo's specific selector for your account) — verify in Brevo's Senders & Domains settings."
            />
          </div>
        </div>

        <div className="mf-card p-4">
          <h2 className="mb-2 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>Brevo connection</h2>
          {brevoAccount.connected ? (
            <>
              <div className="mf-badge mf-badge-success mb-2">Connected</div>
              <div className="text-xs" style={{ color: "var(--color-ink-muted)" }}>{brevoAccount.email}</div>
              {brevoAccount.plan?.map((p, i) => (
                <div key={i} className="mt-1 text-xs" style={{ color: "var(--color-ink-muted)" }}>
                  Plan: {p.type}{p.credits !== undefined ? ` — ${p.credits} credits remaining` : ""}
                </div>
              ))}
            </>
          ) : (
            <>
              <div className="mf-badge mf-badge-error mb-2">Not connected</div>
              <p className="text-xs" style={{ color: "var(--color-ink-muted)" }}>{brevoAccount.error}</p>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="mf-card p-4">
          <div className="text-xl font-semibold" style={{ color: "var(--color-ink)" }}>{suppressionCounts.BOUNCED ?? 0}</div>
          <div className="text-xs" style={{ color: "var(--color-ink-muted)" }}>Bounced (all-time)</div>
        </div>
        <div className="mf-card p-4">
          <div className="text-xl font-semibold" style={{ color: "var(--color-ink)" }}>{suppressionCounts.COMPLAINED ?? 0}</div>
          <div className="text-xs" style={{ color: "var(--color-ink-muted)" }}>Spam complaints (all-time)</div>
        </div>
        <div className="mf-card p-4">
          <div className="text-xl font-semibold" style={{ color: "var(--color-ink)" }}>{suppressionCounts.UNSUBSCRIBED ?? 0}</div>
          <div className="text-xs" style={{ color: "var(--color-ink-muted)" }}>Unsubscribed (all-time)</div>
        </div>
        <div className="mf-card p-4">
          <div className="text-xl font-semibold" style={{ color: "var(--color-ink)" }}>{bounceEvents30d + complaintEvents30d}</div>
          <div className="text-xs" style={{ color: "var(--color-ink-muted)" }}>Bounces + complaints (last 30d)</div>
        </div>
      </div>
    </div>
  );
}
