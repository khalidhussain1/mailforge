"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Users, X } from "lucide-react";

interface Option {
  id: string;
  name: string;
}

interface PickedContact {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  status: string;
}

type AudienceMode = "all" | "segment" | "pick";

interface AudienceEstimate {
  eligible: number;
  excludedUnsubscribed: number;
  excludedSuppressed: number;
  total: number;
}

export function CreateCampaignForm({ templates, segments }: { templates: Option[]; segments: Option[] }) {
  const router = useRouter();
  const [mode, setMode] = useState<AudienceMode>("all");
  const [segmentId, setSegmentId] = useState("");
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PickedContact[]>([]);
  const [searching, setSearching] = useState(false);
  const [picked, setPicked] = useState<PickedContact[]>([]);
  const [estimate, setEstimate] = useState<AudienceEstimate | null>(null);
  const [estimating, startEstimating] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (mode === "pick") return;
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
  }, [segmentId, mode]);

  // Debounced contact search for the hand-pick mode.
  useEffect(() => {
    if (mode !== "pick" || query.trim().length < 2) return;
    let cancelled = false;
    const timer = setTimeout(async () => {
      setSearching(true);
      const res = await fetch(`/api/contacts/search?q=${encodeURIComponent(query.trim())}`);
      const data = await res.json();
      if (!cancelled) {
        setResults(data.contacts ?? []);
        setSearching(false);
      }
    }, 250);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [query, mode]);

  const pickedIds = new Set(picked.map((c) => c.id));

  function togglePick(contact: PickedContact) {
    setPicked((prev) => (pickedIds.has(contact.id) ? prev.filter((c) => c.id !== contact.id) : [...prev, contact]));
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setError(null);
    if (mode === "pick" && picked.length === 0) {
      setError("Search and select at least one contact.");
      return;
    }
    setLoading(true);
    const form = new FormData(formEl);
    const scheduledAt = form.get("scheduledAt") as string;
    const res = await fetch("/api/campaigns", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        templateId: form.get("templateId"),
        segmentId: mode === "segment" ? segmentId || undefined : undefined,
        contactIds: mode === "pick" ? picked.map((c) => c.id) : undefined,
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
    setMode("all");
    setPicked([]);
    setQuery("");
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
      <div className="flex flex-wrap gap-3 text-xs" style={{ color: "var(--color-ink)" }}>
        <label className="flex items-center gap-1">
          <input type="radio" checked={mode === "all"} onChange={() => setMode("all")} /> All subscribed contacts
        </label>
        {segments.length > 0 && (
          <label className="flex items-center gap-1">
            <input type="radio" checked={mode === "segment"} onChange={() => setMode("segment")} /> A segment
          </label>
        )}
        <label className="flex items-center gap-1">
          <input type="radio" checked={mode === "pick"} onChange={() => setMode("pick")} /> Choose specific contacts
        </label>
      </div>

      {mode === "segment" && (
        <select value={segmentId} onChange={(e) => setSegmentId(e.target.value)} required className="mf-input">
          <option value="">Select segment...</option>
          {segments.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
      )}

      {mode === "pick" && (
        <div className="flex flex-col gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-2 top-1/2 -translate-y-1/2" style={{ color: "var(--color-ink-muted)" }} />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by email or name..."
              className="mf-input w-full"
              style={{ paddingLeft: 28 }}
            />
          </div>

          {query.trim().length >= 2 && (
            <div className="max-h-56 overflow-y-auto rounded-md border" style={{ borderColor: "var(--color-border)" }}>
              {searching && results.length === 0 ? (
                <p className="p-2 text-xs" style={{ color: "var(--color-ink-muted)" }}>Searching...</p>
              ) : results.length === 0 ? (
                <p className="p-2 text-xs" style={{ color: "var(--color-ink-muted)" }}>No contacts found.</p>
              ) : (
                results.map((c) => {
                  const canReceive = c.status === "SUBSCRIBED";
                  const name = [c.firstName, c.lastName].filter(Boolean).join(" ");
                  return (
                    <label
                      key={c.id}
                      className="flex cursor-pointer items-center gap-2 px-2 py-1.5 text-sm"
                      style={{ color: canReceive ? "var(--color-ink)" : "var(--color-ink-muted)", opacity: canReceive ? 1 : 0.6 }}
                    >
                      <input type="checkbox" disabled={!canReceive} checked={pickedIds.has(c.id)} onChange={() => togglePick(c)} />
                      <span className="truncate">{c.email}</span>
                      {name && <span className="truncate text-xs" style={{ color: "var(--color-ink-muted)" }}>{name}</span>}
                      {!canReceive && <span className="ml-auto text-xs">{c.status.toLowerCase()}</span>}
                    </label>
                  );
                })
              )}
            </div>
          )}

          {picked.length > 0 && (
            <div className="flex flex-wrap gap-1">
              {picked.map((c) => (
                <span
                  key={c.id}
                  className="flex items-center gap-1 rounded-full px-2 py-0.5 text-xs"
                  style={{ background: "var(--color-canvas)", color: "var(--color-ink)" }}
                >
                  {c.email}
                  <button type="button" onClick={() => togglePick(c)} aria-label={`Remove ${c.email}`}>
                    <X size={12} />
                  </button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs" style={{ background: "var(--color-canvas)", color: "var(--color-ink-muted)" }}>
        <Users size={13} />
        {mode === "pick" ? (
          <span>
            <strong style={{ color: "var(--color-ink)" }}>{picked.length}</strong> selected contact(s) will receive this
          </span>
        ) : estimating ? (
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
