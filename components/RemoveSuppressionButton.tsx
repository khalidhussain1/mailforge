"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { confirmDialog } from "@/lib/confirm";

export function RemoveSuppressionButton({ id }: { id: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    if (!(await confirmDialog("Remove this address from the suppression list? They'll become eligible for future campaigns again."))) return;
    setLoading(true);
    await fetch(`/api/suppression/${id}`, { method: "DELETE" });
    setLoading(false);
    router.refresh();
  }

  return (
    <button onClick={handleClick} disabled={loading} className="mf-btn mf-btn-secondary" style={{ padding: "4px 9px", fontSize: "0.75rem" }}>
      <X size={12} /> Remove
    </button>
  );
}
