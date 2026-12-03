import Link from "next/link";
import { TrendingUp } from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { getAudienceGrowth, getSourceBreakdown, RANGE_LABELS, resolveRange, type RangeKey } from "@/lib/dashboard/metrics";
import { AudienceGrowthChart } from "@/components/charts/AudienceGrowthChart";

export default async function AudienceGrowthPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;

  const { range } = await searchParams;
  const { key, from, to } = resolveRange(range);

  const [growth, sources] = await Promise.all([
    getAudienceGrowth(workspace.id, from, to),
    getSourceBreakdown(workspace.id),
  ]);

  const netChange = growth.length > 0 ? growth[growth.length - 1].cumulative - growth[0].cumulative + growth[0].newContacts : 0;
  const totalContacts = sources.reduce((sum, s) => sum + s.count, 0);
  const maxSourceCount = Math.max(1, ...sources.map((s) => s.count));

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="flex items-center gap-2 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>
          <TrendingUp size={20} strokeWidth={2} style={{ color: "var(--color-accent)" }} />
          Audience Growth
        </h1>
        <div className="flex gap-1 rounded-lg border p-1" style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}>
          {(Object.keys(RANGE_LABELS) as RangeKey[]).map((r) => (
            <Link
              key={r}
              href={`/audience-growth?range=${r}`}
              className="rounded-md px-2.5 py-1 text-xs font-medium"
              style={r === key ? { background: "var(--color-accent)", color: "white" } : { color: "var(--color-ink-muted)" }}
            >
              {RANGE_LABELS[r]}
            </Link>
          ))}
        </div>
      </div>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-3">
        <div className="mf-card p-4">
          <div className="text-xl font-semibold" style={{ color: "var(--color-ink)" }}>{totalContacts}</div>
          <div className="text-xs" style={{ color: "var(--color-ink-muted)" }}>Total contacts (all-time)</div>
        </div>
        <div className="mf-card p-4">
          <div className="text-xl font-semibold" style={{ color: netChange >= 0 ? "var(--color-success)" : "var(--color-error)" }}>
            {netChange >= 0 ? "+" : ""}{netChange}
          </div>
          <div className="text-xs" style={{ color: "var(--color-ink-muted)" }}>New contacts, {RANGE_LABELS[key].toLowerCase()}</div>
        </div>
      </div>

      <div className="mf-card mb-6 p-4">
        <h2 className="mb-2 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>Total contacts over time</h2>
        <AudienceGrowthChart data={growth} />
      </div>

      <div className="mf-card p-4">
        <h2 className="mb-3 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>How contacts entered your list (all-time)</h2>
        {sources.length === 0 ? (
          <p className="text-xs" style={{ color: "var(--color-ink-faint)" }}>No contacts yet.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {sources.map((s) => (
              <div key={s.source} className="flex items-center gap-2 text-sm">
                <div className="w-40 shrink-0 text-xs" style={{ color: "var(--color-ink-muted)" }}>{s.source}</div>
                <div className="h-2.5 flex-1 overflow-hidden rounded-full" style={{ background: "var(--color-canvas)" }}>
                  <div
                    className="h-2.5 rounded-full"
                    style={{ width: `${(s.count / maxSourceCount) * 100}%`, background: "var(--color-accent)" }}
                  />
                </div>
                <div className="w-10 shrink-0 text-right text-xs" style={{ color: "var(--color-ink)" }}>{s.count}</div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
