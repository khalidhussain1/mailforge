"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Send } from "lucide-react";
import { toast } from "@/lib/toast";
import { confirmDialog } from "@/lib/confirm";

export function SendCampaignButton({ campaignId }: { campaignId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    if (!(await confirmDialog("Queue this campaign for sending now? Delivery happens gradually via the worker process."))) return;
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/campaigns/${campaignId}/send`, { method: "POST" });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(JSON.stringify(data.error));
      return;
    }
    if (data.queued === 0) {
      toast.error(
        "0 contacts were queued — nobody will receive this campaign. This usually means no contacts have confirmed their subscription yet (status must be SUBSCRIBED, not UNCONFIRMED).",
      );
    } else {
      toast.success(`Queued ${data.queued} contact(s) for sending.`);
    }
    router.refresh();
  }

  return (
    <span>
      <button onClick={handleClick} disabled={loading} className="mf-btn mf-btn-primary" style={{ padding: "5px 10px", fontSize: "0.75rem" }}>
        <Send size={12} /> {loading ? "Queuing..." : "Send now"}
      </button>
      {error && <span className="ml-2 text-xs" style={{ color: "var(--color-error)" }}>{error}</span>}
    </span>
  );
}
