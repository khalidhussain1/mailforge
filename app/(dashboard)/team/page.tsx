import { UsersRound, AlertTriangle } from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { db } from "@/lib/db";
import { AddTeamMemberForm } from "@/components/AddTeamMemberForm";
import { RemoveTeamMemberButton } from "@/components/RemoveTeamMemberButton";

export default async function TeamPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;

  const members = await db.workspaceMember.findMany({
    where: { workspaceId: workspace.id },
    include: { user: { select: { id: true, email: true, name: true } } },
    orderBy: { createdAt: "asc" },
  });

  return (
    <div>
      <h1 className="mb-2 flex items-center gap-2 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>
        <UsersRound size={20} strokeWidth={2} style={{ color: "var(--color-accent)" }} />
        Team &amp; Permissions
      </h1>
      <p className="mb-4 max-w-2xl text-sm" style={{ color: "var(--color-ink-muted)" }}>
        Everyone added here gets full access to this workspace&apos;s contacts, campaigns, and settings.
      </p>

      <div className="mf-card mb-4 flex items-start gap-3 p-4" style={{ borderColor: "var(--color-warning)" }}>
        <AlertTriangle size={16} style={{ color: "var(--color-warning)" }} className="mt-0.5 shrink-0" />
        <p className="text-xs" style={{ color: "var(--color-ink)" }}>
          Owner vs. Member is recorded but not yet enforced — every member currently has the same full access
          regardless of role. Use this only to control <em>who</em> has access, not to restrict what they can do.
        </p>
      </div>

      <div className="mf-card mb-6 max-w-xl p-4">
        <AddTeamMemberForm />
      </div>

      <div className="mf-card overflow-hidden">
        <table className="mf-table">
          <thead>
            <tr>
              <th>Email</th>
              <th>Name</th>
              <th>Role</th>
              <th>Added</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {members.map((m) => (
              <tr key={m.id}>
                <td style={{ color: "var(--color-ink)" }}>{m.user.email}</td>
                <td style={{ color: "var(--color-ink-muted)" }}>{m.user.name ?? "—"}</td>
                <td><span className={`mf-badge ${m.role === "OWNER" ? "mf-badge-violet" : "mf-badge-neutral"}`}>{m.role}</span></td>
                <td style={{ color: "var(--color-ink-muted)" }}>{m.createdAt.toLocaleDateString()}</td>
                <td><RemoveTeamMemberButton memberId={m.id} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
