import { FileBarChart, Download } from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function ReportsPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;

  const [contactCount, campaignCount] = await Promise.all([
    db.contact.count({ where: { workspaceId: workspace.id } }),
    db.campaign.count({ where: { workspaceId: workspace.id } }),
  ]);

  return (
    <div>
      <h1 className="mb-2 flex items-center gap-2 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>
        <FileBarChart size={20} strokeWidth={2} style={{ color: "var(--color-accent)" }} />
        Reports
      </h1>
      <p className="mb-6 max-w-2xl text-sm" style={{ color: "var(--color-ink-muted)" }}>
        Real-time dashboards live on the Campaign Analytics and Audience Growth pages. This page is for taking your
        data with you — real CSV exports, generated fresh from the database every time you download.
      </p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="mf-card p-4">
          <h2 className="mb-1 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>All contacts</h2>
          <p className="mb-3 text-xs" style={{ color: "var(--color-ink-muted)" }}>
            {contactCount} contact(s) — email, name, phone, status, source, tags.
          </p>
          <a href="/api/reports/contacts" className="mf-btn mf-btn-secondary" style={{ width: "fit-content" }}>
            <Download size={14} /> Download contacts.csv
          </a>
        </div>

        <div className="mf-card p-4">
          <h2 className="mb-1 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>Campaign performance</h2>
          <p className="mb-3 text-xs" style={{ color: "var(--color-ink-muted)" }}>
            {campaignCount} campaign(s) — sent/opened/clicked/bounced counts and rates.
          </p>
          <a href="/api/reports/campaigns" className="mf-btn mf-btn-secondary" style={{ width: "fit-content" }}>
            <Download size={14} /> Download campaigns.csv
          </a>
        </div>
      </div>
    </div>
  );
}
