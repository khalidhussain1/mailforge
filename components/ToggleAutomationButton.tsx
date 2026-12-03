"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pause, Play } from "lucide-react";

export function ToggleAutomationButton({ automationId, status }: { automationId: string; status: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const next = status === "ACTIVE" ? "PAUSED" : "ACTIVE";

  async function handleClick() {
    setLoading(true);
    await fetch(`/api/automations/${automationId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ status: next }),
    });
    setLoading(false);
    router.refresh();
  }

  return (
    <button onClick={handleClick} disabled={loading} className="mf-btn mf-btn-secondary" style={{ padding: "4px 9px", fontSize: "0.75rem" }}>
      {next === "ACTIVE" ? <Play size={12} /> : <Pause size={12} />}
      {loading ? "..." : next === "ACTIVE" ? "Activate" : "Pause"}
    </button>
  );
}
