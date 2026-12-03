import { Filter } from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { db } from "@/lib/db";
import { CreateSegmentForm } from "@/components/CreateSegmentForm";
import { SegmentPreviewButton } from "@/components/SegmentPreviewButton";
import { describeRules } from "@/lib/segmentation/describe";
import type { SegmentRules } from "@/lib/segmentation/engine";

export default async function SegmentsPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;

  const [segments, tags] = await Promise.all([
    db.segment.findMany({ where: { workspaceId: workspace.id }, orderBy: { createdAt: "desc" } }),
    db.tag.findMany({ where: { workspaceId: workspace.id }, orderBy: { name: "asc" }, select: { name: true } }),
  ]);
  const tagNames = tags.map((t) => t.name);

  return (
    <div>
      <h1 className="mb-2 flex items-center gap-2 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>
        <Filter size={20} strokeWidth={2} style={{ color: "var(--color-accent)" }} />
        Segments
      </h1>
      <p className="mb-4 max-w-2xl text-sm" style={{ color: "var(--color-ink-muted)" }}>
        Segments are rule-based and dynamic: a contact is in or out based on attributes, tags, and behavior
        (e.g. email opens in the last 30 days), re-evaluated every time a campaign or automation uses it.
      </p>
      <div className="mf-card mb-6 max-w-xl p-4">
        <CreateSegmentForm tagNames={tagNames} />
      </div>

      <div className="flex flex-col gap-2">
        {segments.map((s) => {
          const { matchLabel, lines } = describeRules(s.rules as unknown as SegmentRules);
          return (
            <div key={s.id} className="mf-card p-4">
              <div className="flex items-center justify-between">
                <span className="font-medium" style={{ color: "var(--color-ink)" }}>{s.name}</span>
                <SegmentPreviewButton segmentId={s.id} />
              </div>
              <div className="mt-2 rounded-md p-2 text-xs" style={{ background: "var(--color-canvas)" }}>
                <div className="mb-1 font-medium" style={{ color: "var(--color-ink-muted)" }}>{matchLabel}</div>
                <ul className="list-disc pl-4" style={{ color: "var(--color-ink)" }}>
                  {lines.map((line, i) => <li key={i}>{line}</li>)}
                </ul>
              </div>
            </div>
          );
        })}
      </div>
      {segments.length === 0 && (
        <p className="mf-card p-8 text-center text-sm" style={{ color: "var(--color-ink-faint)" }}>No segments yet.</p>
      )}
    </div>
  );
}
