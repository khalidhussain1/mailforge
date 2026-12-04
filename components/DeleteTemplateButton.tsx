"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { confirmDialog } from "@/lib/confirm";

export function DeleteTemplateButton({ templateId, templateName }: { templateId: string; templateName: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    if (!(await confirmDialog(`Delete "${templateName}"? This can't be undone.`))) return;
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/templates/${templateId}`, { method: "DELETE" });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(typeof data.error === "string" ? data.error : "Could not delete template");
      return;
    }
    router.refresh();
  }

  return (
    <div>
      <button
        onClick={handleClick}
        disabled={loading}
        className="mf-btn mf-btn-secondary"
        style={{ padding: "4px 9px", fontSize: "0.7rem", color: "var(--color-error)" }}
        aria-label="Delete template"
      >
        <Trash2 size={12} /> {loading ? "Deleting..." : "Delete"}
      </button>
      {error && <p className="mt-1 text-xs" style={{ color: "var(--color-error)" }}>{error}</p>}
    </div>
  );
}
