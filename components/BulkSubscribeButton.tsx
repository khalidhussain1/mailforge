"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { toast } from "@/lib/toast";
import { confirmDialog } from "@/lib/confirm";

export function BulkSubscribeButton() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    if (!(await confirmDialog("Mark every contact that isn't already subscribed as SUBSCRIBED, without going through email confirmation? Only do this if they've genuinely agreed to receive emails."))) return;
    setLoading(true);
    const res = await fetch("/api/contacts/bulk-subscribe", { method: "POST" });
    const data = await res.json();
    setLoading(false);
    router.refresh();
    if (res.ok) toast.success(`Marked ${data.updated} contact(s) as subscribed.`);
    else toast.error("Something went wrong — please try again.");
  }

  return (
    <button onClick={handleClick} disabled={loading} className="mf-btn mf-btn-secondary">
      <CheckCircle2 size={14} /> {loading ? "Updating..." : "Mark all as subscribed"}
    </button>
  );
}
