"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { NAV_GROUPS } from "@/lib/nav/items";

const FLAT_ITEMS = NAV_GROUPS.flatMap((g) => g.items.filter((i) => i.href)) as {
  href: string;
  label: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
}[];

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return FLAT_ITEMS;
    return FLAT_ITEMS.filter((i) => i.label.toLowerCase().includes(q));
  }, [query]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!open) {
          setQuery("");
          setSelected(0);
          requestAnimationFrame(() => inputRef.current?.focus());
        }
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  function go(href: string) {
    router.push(href);
    setOpen(false);
  }

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[15vh]"
      style={{ background: "rgba(15,23,42,0.35)" }}
      onClick={() => setOpen(false)}
    >
      <div
        className="mf-card w-full max-w-lg overflow-hidden p-0"
        onClick={(e) => e.stopPropagation()}
        style={{ boxShadow: "0 20px 50px rgba(0,0,0,0.25)" }}
      >
        <div className="flex items-center gap-2 border-b px-3 py-2.5" style={{ borderColor: "var(--color-border)" }}>
          <Search size={15} style={{ color: "var(--color-ink-faint)" }} />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setSelected(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") {
                e.preventDefault();
                setSelected((s) => Math.min(s + 1, results.length - 1));
              } else if (e.key === "ArrowUp") {
                e.preventDefault();
                setSelected((s) => Math.max(s - 1, 0));
              } else if (e.key === "Enter" && results[selected]) {
                go(results[selected].href);
              }
            }}
            placeholder="Jump to a page..."
            className="w-full border-none bg-transparent text-sm outline-none"
            style={{ color: "var(--color-ink)" }}
          />
          <kbd className="rounded px-1.5 py-0.5 text-[10px]" style={{ background: "var(--color-canvas)", color: "var(--color-ink-faint)" }}>ESC</kbd>
        </div>
        <div className="max-h-80 overflow-y-auto p-1.5">
          {results.length === 0 && (
            <p className="px-3 py-6 text-center text-sm" style={{ color: "var(--color-ink-faint)" }}>No matching pages.</p>
          )}
          {results.map((item, i) => {
            const Icon = item.icon;
            return (
              <button
                key={item.href}
                onClick={() => go(item.href)}
                onMouseEnter={() => setSelected(i)}
                className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-sm"
                style={{
                  background: i === selected ? "var(--color-info-bg)" : "transparent",
                  color: i === selected ? "var(--color-accent)" : "var(--color-ink)",
                }}
              >
                <Icon size={15} strokeWidth={1.75} />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
