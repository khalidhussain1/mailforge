"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Repeat2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { confirmDialog } from "@/lib/confirm";

export function FollowUpButton({ campaignId, nonClickerCount }: { campaignId: string; nonClickerCount: number }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    if (!(await confirmDialog(`Send a follow-up to the ${nonClickerCount} contact(s) who didn't click? This creates and queues a new campaign using the same template.`))) return;
    setLoading(true);
    const res = await fetch(`/api/campaigns/${campaignId}/follow-up`, { method: "POST" });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      toast.error(typeof data.error === "string" ? data.error : "Couldn't create the follow-up.");
      return;
    }
    toast.success(`Follow-up queued for ${data.queued} contact(s).`);
    router.refresh();
  }

  if (nonClickerCount === 0) return null;

  return (
    <button onClick={handleClick} disabled={loading} className="mf-btn mf-btn-secondary" style={{ padding: "5px 10px", fontSize: "0.75rem" }}>
      <Repeat2 size={12} /> {loading ? "Queuing..." : `Follow up (${nonClickerCount})`}
    </button>
  );
}
