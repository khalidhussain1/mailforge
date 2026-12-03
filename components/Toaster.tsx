"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, XCircle, Info, X } from "lucide-react";
import { subscribeToasts, type ToastInput, type ToastVariant } from "@/lib/toast";

type ToastItem = ToastInput & { id: number };

const ICON: Record<ToastVariant, typeof Info> = {
  success: CheckCircle2,
  error: XCircle,
  info: Info,
};

const COLOR: Record<ToastVariant, string> = {
  success: "var(--color-success)",
  error: "var(--color-error)",
  info: "var(--color-accent)",
};

let nextId = 1;

export function Toaster() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  useEffect(() => {
    return subscribeToasts((toast) => {
      const id = nextId++;
      setToasts((prev) => [...prev, { ...toast, id }]);
      setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
    });
  }, []);

  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex w-80 flex-col gap-2">
      {toasts.map((t) => {
        const Icon = ICON[t.variant ?? "info"];
        return (
          <div
            key={t.id}
            className="mf-card flex items-start gap-2 p-3 text-sm shadow-lg"
            style={{ borderLeft: `3px solid ${COLOR[t.variant ?? "info"]}`, animation: "mf-toast-in 0.2s ease-out" }}
          >
            <Icon size={16} style={{ color: COLOR[t.variant ?? "info"], flexShrink: 0, marginTop: 1 }} />
            <span className="flex-1" style={{ color: "var(--color-ink)" }}>{t.message}</span>
            <button
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              style={{ color: "var(--color-ink-faint)" }}
              aria-label="Dismiss"
            >
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
