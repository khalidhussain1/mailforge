"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save } from "lucide-react";

export function SenderIdentityForm({
  defaultFromName,
  defaultFromEmail,
  defaultSupportEmail,
  envFromName,
  envFromEmail,
}: {
  defaultFromName: string;
  defaultFromEmail: string;
  defaultSupportEmail: string;
  envFromName: string;
  envFromEmail: string;
}) {
  const router = useRouter();
  const [fromName, setFromName] = useState(defaultFromName);
  const [fromEmail, setFromEmail] = useState(defaultFromEmail);
  const [supportEmail, setSupportEmail] = useState(defaultSupportEmail);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSaved(false);
    setLoading(true);
    const res = await fetch("/api/workspace", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ fromName, fromEmail, supportEmail }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(JSON.stringify(data.error));
      return;
    }
    setSaved(true);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1 text-xs" style={{ color: "var(--color-ink-muted)" }}>
        Sender name (shown to recipients instead of &quot;{envFromName}&quot;)
        <input value={fromName} onChange={(e) => setFromName(e.target.value)} placeholder={envFromName} className="mf-input" />
      </label>
      <label className="flex flex-col gap-1 text-xs" style={{ color: "var(--color-ink-muted)" }}>
        Sender email (requires this address to be a verified sender in Brevo)
        <input value={fromEmail} onChange={(e) => setFromEmail(e.target.value)} type="email" placeholder={envFromEmail} className="mf-input" />
      </label>
      <label className="flex flex-col gap-1 text-xs" style={{ color: "var(--color-ink-muted)" }}>
        Support / reply-to email
        <input value={supportEmail} onChange={(e) => setSupportEmail(e.target.value)} type="email" placeholder={envFromEmail} className="mf-input" />
      </label>
      <div className="flex items-center gap-2">
        <button disabled={loading} className="mf-btn mf-btn-primary self-start">
          <Save size={14} /> {loading ? "Saving..." : "Save"}
        </button>
        {saved && <span className="text-xs" style={{ color: "var(--color-success)" }}>Saved.</span>}
      </div>
      {error && <p className="text-sm" style={{ color: "var(--color-error)" }}>{error}</p>}
    </form>
  );
}
