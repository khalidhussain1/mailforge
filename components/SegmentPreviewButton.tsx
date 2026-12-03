"use client";

import { useState } from "react";
import { Users } from "lucide-react";

export function SegmentPreviewButton({ segmentId }: { segmentId: string }) {
  const [result, setResult] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    const res = await fetch(`/api/segments/${segmentId}/preview`);
    const data = await res.json();
    setLoading(false);
    setResult(res.ok ? `${data.count} matching contact(s)` : "Error loading preview");
  }

  return (
    <span className="flex items-center gap-2 text-xs">
      <button onClick={handleClick} disabled={loading} className="mf-btn mf-btn-secondary" style={{ padding: "4px 9px", fontSize: "0.75rem" }}>
        <Users size={12} /> {loading ? "Checking..." : "Preview count"}
      </button>
      {result && <span style={{ color: "var(--color-ink-muted)" }}>{result}</span>}
    </span>
  );
}
