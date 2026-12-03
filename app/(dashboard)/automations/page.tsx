import { Workflow } from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { db } from "@/lib/db";
import { CreateAutomationForm } from "@/components/CreateAutomationForm";
import { ToggleAutomationButton } from "@/components/ToggleAutomationButton";

const STATUS_BADGE: Record<string, string> = {
  DRAFT: "mf-badge-neutral",
  ACTIVE: "mf-badge-success",
  PAUSED: "mf-badge-warning",
};

export default async function AutomationsPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;

  const [automations, segments, templates] = await Promise.all([
    db.automation.findMany({
      where: { workspaceId: workspace.id },
      orderBy: { createdAt: "desc" },
      include: { steps: { orderBy: { order: "asc" } }, _count: { select: { runs: true } } },
    }),
    db.segment.findMany({ where: { workspaceId: workspace.id }, select: { id: true, name: true } }),
    db.emailTemplate.findMany({ where: { workspaceId: workspace.id }, select: { id: true, name: true } }),
  ]);
  const templateNameById = new Map(templates.map((t) => [t.id, t.name]));

  function describeStep(s: { order: number; type: string; config: unknown; templateId: string | null }): string {
    const cfg = (s.config ?? {}) as Record<string, unknown>;
    if (s.type === "SEND_EMAIL") return `Send: ${(s.templateId && templateNameById.get(s.templateId)) || "(unknown template)"}`;
    if (s.type === "WAIT") return `Wait ${cfg.hours ?? "?"}h`;
    if (s.type === "ADD_TAG") return `+ Tag "${cfg.tagName ?? ""}"`;
    if (s.type === "REMOVE_TAG") return `− Tag "${cfg.tagName ?? ""}"`;
    if (s.type === "WEBHOOK") return `Webhook: ${cfg.url ?? ""}`;
    if (s.type === "CONDITION") {
      const valuePart = cfg.op === "exists" ? "" : ` ${JSON.stringify(cfg.value)}`;
      return `If ${cfg.field} ${cfg.op}${valuePart} → step ${cfg.onTrueStepOrder} / else step ${cfg.onFalseStepOrder}`;
    }
    if (s.type === "JUMP") return `↷ skip to step ${cfg.toOrder}`;
    return s.type;
  }

  return (
    <div>
      <h1 className="mb-6 flex items-center gap-2 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>
        <Workflow size={20} strokeWidth={2} style={{ color: "var(--color-accent)" }} />
        Automations (sales funnels)
      </h1>

      <div className="mf-card mb-6 max-w-2xl p-4">
        <CreateAutomationForm segments={segments} templates={templates} />
      </div>

      <div className="flex flex-col gap-3">
        {automations.map((a) => (
          <div key={a.id} className="mf-card p-4">
            <div className="flex items-center justify-between">
              <div>
                <span className="font-medium" style={{ color: "var(--color-ink)" }}>{a.name}</span>
                <span className="ml-2 text-xs" style={{ color: "var(--color-ink-muted)" }}>
                  trigger: {a.trigger} · {a._count.runs} contact(s) ever enrolled
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className={`mf-badge ${STATUS_BADGE[a.status]}`}>{a.status}</span>
                <ToggleAutomationButton automationId={a.id} status={a.status} />
              </div>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-1.5">
              {a.steps.map((s, i) => (
                <span key={s.id} className="flex items-center gap-1.5">
                  <span className={`mf-badge ${s.type === "CONDITION" || s.type === "JUMP" ? "mf-badge-violet" : "mf-badge-neutral"}`}>
                    {s.order}: {describeStep(s)}
                  </span>
                  {i < a.steps.length - 1 && <span style={{ color: "var(--color-ink-faint)" }}>→</span>}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
      {automations.length === 0 && (
        <p className="mf-card p-8 text-center text-sm" style={{ color: "var(--color-ink-faint)" }}>No automations yet.</p>
      )}
    </div>
  );
}
