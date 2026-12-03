"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";

export function CreateTagForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formEl = e.currentTarget;
    setError(null);
    setLoading(true);
    const form = new FormData(formEl);
    const res = await fetch("/api/tags", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: form.get("name") }),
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
    <form onSubmit={handleSubmit} className="flex items-end gap-2">
      <input name="name" placeholder="Tag name, e.g. vip-customer" required className="mf-input" />
      <button disabled={loading} className="mf-btn mf-btn-primary">
        <Plus size={14} /> {loading ? "Creating..." : "Create tag"}
      </button>
      {error && <span className="text-sm" style={{ color: "var(--color-error)" }}>{error}</span>}
    </form>
  );
}
