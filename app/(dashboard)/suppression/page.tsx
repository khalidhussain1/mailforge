import { ShieldOff } from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { db } from "@/lib/db";
import { AddSuppressionForm } from "@/components/AddSuppressionForm";
import { RemoveSuppressionButton } from "@/components/RemoveSuppressionButton";

const REASON_BADGE: Record<string, string> = {
  UNSUBSCRIBED: "mf-badge-neutral",
  BOUNCED: "mf-badge-error",
  COMPLAINED: "mf-badge-error",
  MANUAL: "mf-badge-warning",
};

export default async function SuppressionPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;

  const suppressions = await db.suppression.findMany({
    where: { workspaceId: workspace.id },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  return (
    <div>
      <h1 className="mb-2 flex items-center gap-2 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>
        <ShieldOff size={20} strokeWidth={2} style={{ color: "var(--color-accent)" }} />
        Suppression List
      </h1>
      <p className="mb-4 max-w-2xl text-sm" style={{ color: "var(--color-ink-muted)" }}>
        Addresses here are never emailed, regardless of what segment or campaign targets them — populated
        automatically from unsubscribes, bounces, and spam complaints, or added manually below.
      </p>

      <div className="mf-card mb-6 p-4">
        <AddSuppressionForm />
      </div>

      <div className="mf-card overflow-hidden">
        <table className="mf-table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Reason</th>
              <th>Added</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {suppressions.map((s) => (
              <tr key={s.id}>
                <td style={{ color: "var(--color-ink)" }}>{s.email}</td>
                <td><span className={`mf-badge ${REASON_BADGE[s.reason]}`}>{s.reason}</span></td>
                <td style={{ color: "var(--color-ink-muted)" }}>{s.createdAt.toLocaleDateString()}</td>
                <td><RemoveSuppressionButton id={s.id} /></td>
              </tr>
            ))}
          </tbody>
        </table>
        {suppressions.length === 0 && (
          <p className="p-8 text-center text-sm" style={{ color: "var(--color-ink-faint)" }}>Nobody is suppressed yet.</p>
        )}
      </div>
    </div>
  );
}
