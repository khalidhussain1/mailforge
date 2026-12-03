"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";

export function AddContactForm() {
  const router = useRouter();
  const [skipConfirmation, setSkipConfirmation] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setError(null);
    setLoading(true);
    const form = new FormData(formEl);
    const res = await fetch("/api/contacts", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        email: form.get("email"),
        firstName: form.get("firstName") || undefined,
        lastName: form.get("lastName") || undefined,
        skipConfirmation,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(JSON.stringify(data.error));
      return;
    }
    formEl.reset();
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <div className="flex flex-wrap items-end gap-2">
        <input name="email" type="email" placeholder="email@example.com" required className="mf-input" />
        <input name="firstName" placeholder="First name" className="mf-input" />
        <input name="lastName" placeholder="Last name" className="mf-input" />
        <button disabled={loading} className="mf-btn mf-btn-primary">
          <UserPlus size={14} /> {loading ? "Adding..." : "Add contact"}
        </button>
        {error && <span className="text-sm" style={{ color: "var(--color-error)" }}>{error}</span>}
      </div>
      <label className="flex items-center gap-2 text-xs" style={{ color: "var(--color-ink-muted)" }}>
        <input type="checkbox" checked={skipConfirmation} onChange={(e) => setSkipConfirmation(e.target.checked)} />
        Already agreed to receive emails — skip confirmation, mark subscribed immediately
      </label>
    </form>
  );
}
