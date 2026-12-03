"use client";

import { useState } from "react";
import { FlaskConical } from "lucide-react";

export function TestSendForm({ campaignId }: { campaignId: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setStatus(null);
    const res = await fetch(`/api/campaigns/${campaignId}/test-send`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json();
    setLoading(false);
    setStatus(res.ok ? "Test sent." : `Error: ${JSON.stringify(data.error)}`);
  }

  return (
    <form onSubmit={handleSubmit} className="flex items-center gap-1.5">
      <input
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        type="email"
        placeholder="test@you.com"
        required
        className="mf-input"
        style={{ padding: "4px 8px", fontSize: "0.75rem", width: 140 }}
      />
      <button disabled={loading} className="mf-btn mf-btn-secondary" style={{ padding: "4px 9px", fontSize: "0.75rem" }}>
        <FlaskConical size={12} /> {loading ? "Sending..." : "Test"}
      </button>
      {status && <span className="text-xs" style={{ color: "var(--color-ink-muted)" }}>{status}</span>}
    </form>
  );
}
