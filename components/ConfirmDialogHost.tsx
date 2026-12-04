"use client";

import { useEffect, useState } from "react";
import { subscribeConfirm, type ConfirmRequest } from "@/lib/confirm";

export function ConfirmDialogHost() {
  const [pending, setPending] = useState<ConfirmRequest | null>(null);

  useEffect(() => {
    return subscribeConfirm((request) => setPending(request));
  }, []);

  if (!pending) return null;

  function respond(value: boolean) {
    pending!.resolve(value);
    setPending(null);
  }

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      style={{ background: "rgba(17,24,39,0.45)" }}
      onClick={() => respond(false)}
    >
      <div
        className="mf-card w-full max-w-sm p-5"
        style={{ animation: "mf-toast-in 0.15s ease-out" }}
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-sm" style={{ color: "var(--color-ink)" }}>{pending.message}</p>
        <div className="mt-4 flex justify-end gap-2">
          <button onClick={() => respond(false)} className="mf-btn mf-btn-secondary">Cancel</button>
          <button onClick={() => respond(true)} className="mf-btn mf-btn-primary">Confirm</button>
        </div>
      </div>
    </div>
  );
}
