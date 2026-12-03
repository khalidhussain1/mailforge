import { Building2 } from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { db } from "@/lib/db";
import { CreateCompanyForm } from "@/components/CreateCompanyForm";

export default async function CompaniesPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;

  const companies = await db.company.findMany({
    where: { workspaceId: workspace.id },
    orderBy: { name: "asc" },
    include: { _count: { select: { contacts: true } } },
  });

  return (
    <div>
      <h1 className="mb-2 flex items-center gap-2 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>
        <Building2 size={20} strokeWidth={2} style={{ color: "var(--color-accent)" }} />
        Companies
      </h1>
      <p className="mb-6 max-w-2xl text-sm" style={{ color: "var(--color-ink-muted)" }}>
        Group contacts by the organization they belong to — useful if you sell to businesses, not individual
        customers. Assign a contact to a company from their contact detail page.
      </p>

      <div className="mf-card mb-6 max-w-xl p-4">
        <CreateCompanyForm />
      </div>

      <div className="mf-card overflow-hidden">
        <table className="mf-table">
          <thead>
            <tr>
              <th>Name</th>
              <th>Domain</th>
              <th>Contacts</th>
            </tr>
          </thead>
          <tbody>
            {companies.map((c) => (
              <tr key={c.id}>
                <td style={{ color: "var(--color-ink)" }}>{c.name}</td>
                <td style={{ color: "var(--color-ink-muted)" }}>{c.domain ?? "—"}</td>
                <td style={{ color: "var(--color-ink-muted)" }}>{c._count.contacts}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {companies.length === 0 && (
          <p className="p-8 text-center text-sm" style={{ color: "var(--color-ink-faint)" }}>No companies yet.</p>
        )}
      </div>
    </div>
  );
}
