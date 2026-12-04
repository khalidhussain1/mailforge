"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, XCircle } from "lucide-react";
import { confirmDialog } from "@/lib/confirm";

export function ContactStatusButton({ contactId, status }: { contactId: string; status: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function setStatus(newStatus: "SUBSCRIBED" | "UNSUBSCRIBED") {
    if (newStatus === "SUBSCRIBED" && !(await confirmDialog("Mark this contact as subscribed without going through email confirmation? Only do this if they've genuinely agreed to receive emails."))) return;
    setLoading(true);
    await fetch(`/api/contacts/${contactId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    setLoading(false);
    router.refresh();
  }

  if (status === "SUBSCRIBED") {
    return (
      <button onClick={() => setStatus("UNSUBSCRIBED")} disabled={loading} className="mf-btn mf-btn-secondary" style={{ fontSize: "0.75rem", padding: "4px 10px" }}>
        <XCircle size={12} /> {loading ? "Updating..." : "Unsubscribe"}
      </button>
    );
  }

  if (status === "UNCONFIRMED" || status === "UNSUBSCRIBED") {
    return (
      <button onClick={() => setStatus("SUBSCRIBED")} disabled={loading} className="mf-btn mf-btn-secondary" style={{ fontSize: "0.75rem", padding: "4px 10px" }}>
        <CheckCircle2 size={12} /> {loading ? "Updating..." : "Mark as subscribed"}
      </button>
    );
  }

  return null;
}
