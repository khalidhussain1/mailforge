import { LayoutTemplate, Sparkles } from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { db } from "@/lib/db";
import { CreateTemplateForm } from "@/components/CreateTemplateForm";
import { DeleteTemplateButton } from "@/components/DeleteTemplateButton";

export default async function TemplatesPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;

  const templates = await db.emailTemplate.findMany({ where: { workspaceId: workspace.id }, orderBy: { createdAt: "desc" } });

  return (
    <div>
      <h1 className="mb-6 flex items-center gap-2 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>
        <LayoutTemplate size={20} strokeWidth={2} style={{ color: "var(--color-accent)" }} />
        Email templates
      </h1>

      <div className="mf-card mb-6 max-w-xl p-4">
        <CreateTemplateForm />
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {templates.map((t) => (
          <div key={t.id} className="mf-card flex items-start justify-between gap-3 p-4">
            <div>
              <div className="font-medium" style={{ color: "var(--color-ink)" }}>{t.name}</div>
              <div className="mt-0.5 text-sm" style={{ color: "var(--color-ink-muted)" }}>{t.subject}</div>
              {t.aiPromptHint && (
                <div className="mf-badge mf-badge-violet mt-2">
                  <Sparkles size={11} /> AI: {t.aiPromptHint}
                </div>
              )}
            </div>
            <DeleteTemplateButton templateId={t.id} templateName={t.name} />
          </div>
        ))}
      </div>
      {templates.length === 0 && (
        <p className="mf-card p-8 text-center text-sm" style={{ color: "var(--color-ink-faint)" }}>No templates yet.</p>
      )}
    </div>
  );
}
