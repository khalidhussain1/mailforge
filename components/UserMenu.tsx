"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, LogOut } from "lucide-react";

export function UserMenu({ name, email }: { name: string; email: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const initial = (name || email).trim().charAt(0).toUpperCase();

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 rounded-md px-2 py-1.5 hover:bg-neutral-100"
      >
        <span
          className="flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold text-white"
          style={{ background: "var(--color-navy)" }}
        >
          {initial}
        </span>
        <span className="hidden text-sm font-medium sm:inline" style={{ color: "var(--color-ink)" }}>
          {name}
        </span>
        <ChevronDown size={14} style={{ color: "var(--color-ink-faint)" }} />
      </button>

      {open && (
        <div
          className="absolute right-0 top-full mt-2 w-56 rounded-lg border bg-white py-1 shadow-lg"
          style={{ borderColor: "var(--color-border)" }}
        >
          <div className="border-b px-3 py-2" style={{ borderColor: "var(--color-border)" }}>
            <div className="truncate text-sm font-medium" style={{ color: "var(--color-ink)" }}>{name}</div>
            <div className="truncate text-xs" style={{ color: "var(--color-ink-muted)" }}>{email}</div>
          </div>
          <button
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              router.push("/login");
              router.refresh();
            }}
            className="flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-neutral-50"
            style={{ color: "var(--color-error)" }}
          >
            <LogOut size={14} /> Log out
          </button>
        </div>
      )}
    </div>
  );
}
