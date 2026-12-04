"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { confirmDialog } from "@/lib/confirm";

export function RemoveTeamMemberButton({ memberId }: { memberId: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleRemove() {
    if (!(await confirmDialog("Remove this person from the workspace?"))) return;
    setLoading(true);
    setError(null);
    const res = await fetch(`/api/workspace/members/${memberId}`, { method: "DELETE" });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(typeof data.error === "string" ? data.error : "Could not remove member");
      return;
    }
    router.refresh();
  }

  return (
    <div className="flex items-center gap-2">
      <button onClick={handleRemove} disabled={loading} style={{ color: "var(--color-ink-faint)" }} aria-label="Remove member">
        <X size={14} />
      </button>
      {error && <span className="text-xs" style={{ color: "var(--color-error)" }}>{error}</span>}
    </div>
  );
}
