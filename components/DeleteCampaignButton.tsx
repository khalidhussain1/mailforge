"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { confirmDialog } from "@/lib/confirm";

export function DeleteCampaignButton({ campaignId, campaignName }: { campaignId: string; campaignName: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    if (!(await confirmDialog(`Delete "${campaignName}"? This removes its recipient/tracking data too and can't be undone.`))) return;
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/campaigns/${campaignId}`, { method: "DELETE" });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(typeof data.error === "string" ? data.error : "Could not delete campaign");
      return;
    }
    router.refresh();
  }

  return (
    <span>
      <button
        onClick={handleClick}
        disabled={loading}
        className="mf-btn mf-btn-secondary"
        style={{ padding: "5px 10px", fontSize: "0.75rem", color: "var(--color-error)" }}
        aria-label="Delete campaign"
      >
        <Trash2 size={12} /> {loading ? "Deleting..." : "Delete"}
      </button>
      {error && <span className="ml-2 text-xs" style={{ color: "var(--color-error)" }}>{error}</span>}
    </span>
  );
}
