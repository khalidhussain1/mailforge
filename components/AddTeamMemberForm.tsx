"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { UserPlus } from "lucide-react";

export function AddTeamMemberForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setError(null);
    setLoading(true);
    const form = new FormData(formEl);
    const res = await fetch("/api/workspace/members", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email: form.get("email"), role: form.get("role") }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(typeof data.error === "string" ? data.error : JSON.stringify(data.error));
      return;
    }
    formEl.reset();
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2">
      <div className="flex items-end gap-2">
        <input name="email" type="email" placeholder="Their account email" required className="mf-input" />
        <select name="role" defaultValue="MEMBER" className="mf-input" style={{ width: "auto" }}>
          <option value="MEMBER">Member</option>
          <option value="OWNER">Owner</option>
        </select>
        <button disabled={loading} className="mf-btn mf-btn-primary">
          <UserPlus size={14} /> {loading ? "Adding..." : "Add"}
        </button>
      </div>
      <p className="text-xs" style={{ color: "var(--color-ink-faint)" }}>
        They need an existing MailForge account under this email — there&apos;s no invite-by-email flow yet.
      </p>
      {error && <p className="text-sm" style={{ color: "var(--color-error)" }}>{error}</p>}
    </form>
  );
}
