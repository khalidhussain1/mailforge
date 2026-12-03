"use client";

import { useState } from "react";
import { Mail } from "lucide-react";

export function PublicSignupForm({ workspaceId }: { workspaceId: string }) {
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setError(null);
    setMessage(null);
    setLoading(true);
    const form = new FormData(formEl);
    const res = await fetch("/api/public/subscribe", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ workspaceId, email: form.get("email"), firstName: form.get("firstName") || undefined }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(data.error ?? "Something went wrong.");
      return;
    }
    setMessage(data.message);
    formEl.reset();
  }

  if (message) {
    return (
      <div className="flex flex-col items-center gap-2 text-center">
        <Mail size={28} style={{ color: "var(--color-accent)" }} />
        <p className="text-sm" style={{ color: "var(--color-ink)" }}>{message}</p>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <input name="firstName" placeholder="First name (optional)" className="mf-input" />
      <input name="email" type="email" placeholder="you@example.com" required className="mf-input" />
      <button disabled={loading} className="mf-btn mf-btn-primary justify-center">
        {loading ? "Signing up..." : "Subscribe"}
      </button>
      {error && <p className="text-sm" style={{ color: "var(--color-error)" }}>{error}</p>}
    </form>
  );
}
