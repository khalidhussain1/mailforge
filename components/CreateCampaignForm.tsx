"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Users } from "lucide-react";

interface Option {
  id: string;
  name: string;
}

interface AudienceEstimate {
  eligible: number;
  excludedUnsubscribed: number;
  excludedSuppressed: number;
  total: number;
}

export function CreateCampaignForm({ templates, segments }: { templates: Option[]; segments: Option[] }) {
  const router = useRouter();
  const [segmentId, setSegmentId] = useState("");
  const [estimate, setEstimate] = useState<AudienceEstimate | null>(null);
  const [estimating, startEstimating] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let cancelled = false;
    startEstimating(async () => {
      const qs = segmentId ? `?segmentId=${segmentId}` : "";
      const res = await fetch(`/api/campaigns/audience-estimate${qs}`);
      const data = await res.json();
      if (!cancelled) setEstimate(data);
    });
    return () => {
      cancelled = true;
    };
  }, [segmentId]);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setError(null);
    setLoading(true);
    const form = new FormData(formEl);
    const scheduledAt = form.get("scheduledAt") as string;
    const res = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        templateId: form.get("templateId"),
        segmentId: form.get("segmentId") || undefined,
        scheduledAt: scheduledAt ? new Date(scheduledAt).toISOString() : undefined,
        dailySendLimit: form.get("dailySendLimit") ? Number(form.get("dailySendLimit")) : undefined,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(JSON.stringify(data.error));
      return;
    }
    formEl.reset();
    setSegmentId("");
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <input name="name" placeholder="Campaign name" required className="mf-input" />
      <select name="templateId" required className="mf-input">
        <option value="">Select template...</option>
        {templates.map((t) => (
          <option key={t.id} value={t.id}>{t.name}</option>
        ))}
      </select>
      <select name="segmentId" value={segmentId} onChange={(e) => setSegmentId(e.target.value)} className="mf-input">
        <option value="">All subscribed contacts</option>
        {segments.map((s) => (
          <option key={s.id} value={s.id}>{s.name}</option>
        ))}
      </select>

      <div className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs" style={{ background: "var(--color-canvas)", color: "var(--color-ink-muted)" }}>
        <Users size={13} />
        {estimating ? (
          "Estimating audience..."
        ) : estimate ? (
          <span>
            <strong style={{ color: "var(--color-ink)" }}>{estimate.eligible}</strong> will receive this
            {estimate.excludedSuppressed > 0 && ` · ${estimate.excludedSuppressed} suppressed excluded`}
            {estimate.excludedUnsubscribed > 0 && ` · ${estimate.excludedUnsubscribed} not subscribed excluded`}
          </span>
        ) : (
          "—"
        )}
      </div>

      <label className="text-xs" style={{ color: "var(--color-ink-muted)" }}>
        Schedule for later (optional):
        <input name="scheduledAt" type="datetime-local" className="mf-input ml-2" />
      </label>
      <label className="text-xs" style={{ color: "var(--color-ink-muted)" }}>
        Daily send limit (optional — e.g. 25 to trickle out instead of sending all at once):
        <input name="dailySendLimit" type="number" min={1} placeholder="No limit" className="mf-input ml-2" style={{ width: 90 }} />
      </label>
      <button disabled={loading} className="mf-btn mf-btn-primary self-start">
        <Plus size={14} /> {loading ? "Saving..." : "Create campaign"}
      </button>
      {error && <p className="text-sm" style={{ color: "var(--color-error)" }}>{error}</p>}
    </form>
  );
}
