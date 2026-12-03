import { Tag as TagIcon } from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { db } from "@/lib/db";
import { CreateTagForm } from "@/components/CreateTagForm";

export default async function TagsPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;

  const tags = await db.tag.findMany({
    where: { workspaceId: workspace.id },
    orderBy: { name: "asc" },
    include: { _count: { select: { contacts: true } } },
  });

  return (
    <div>
      <h1 className="mb-2 flex items-center gap-2 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>
        <TagIcon size={20} strokeWidth={2} style={{ color: "var(--color-accent)" }} />
        Tags
      </h1>
      <p className="mb-4 max-w-2xl text-sm" style={{ color: "var(--color-ink-muted)" }}>
        Tags are applied to contacts by automations (the &quot;Add tag&quot; step), and can be used as segment
        conditions. Create one here to reference it before an automation has created it.
      </p>

      <div className="mf-card mb-6 p-4">
        <CreateTagForm />
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {tags.map((t) => (
          <div key={t.id} className="mf-card p-4">
            <div className="mf-badge mf-badge-info">{t.name}</div>
            <div className="mt-2 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>{t._count.contacts}</div>
            <div className="text-xs" style={{ color: "var(--color-ink-muted)" }}>contact(s)</div>
          </div>
        ))}
      </div>
      {tags.length === 0 && (
        <p className="mf-card p-8 text-center text-sm" style={{ color: "var(--color-ink-faint)" }}>No tags yet.</p>
      )}
    </div>
  );
}
