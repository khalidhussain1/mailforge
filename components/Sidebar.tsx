"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { ChevronsLeft, ChevronsRight } from "lucide-react";
import { NAV_GROUPS as GROUPS } from "@/lib/nav/items";

export function Sidebar({ workspaceName }: { workspaceName: string }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  function toggle() {
    setCollapsed((prev) => !prev);
  }

  return (
    <aside
      className="flex shrink-0 flex-col border-r transition-[width] duration-150"
      style={{ width: collapsed ? 64 : 240, borderColor: "var(--color-border)", background: "var(--color-surface)" }}
    >
      <div className="flex h-14 items-center justify-between border-b px-3" style={{ borderColor: "var(--color-border)" }}>
        {!collapsed && (
          <span className="truncate text-[15px] font-semibold" style={{ color: "var(--color-navy)" }}>
            MailForge
          </span>
        )}
        <button
          onClick={toggle}
          className="ml-auto rounded p-1.5 text-neutral-400 hover:bg-neutral-100 hover:text-neutral-700"
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {collapsed ? <ChevronsRight size={16} /> : <ChevronsLeft size={16} />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-2 py-3">
        {GROUPS.map((group) => (
          <div key={group.label} className="mb-4">
            {!collapsed && (
              <div className="mb-1 px-2 text-[10px] font-semibold uppercase tracking-wider" style={{ color: "var(--color-ink-faint)" }}>
                {group.label}
              </div>
            )}
            <div className="flex flex-col gap-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = item.href && (item.href === "/" ? pathname === "/" : pathname?.startsWith(item.href));
                if (!item.href) {
                  return (
                    <div
                      key={item.label}
                      title={collapsed ? `${item.label} — planned` : undefined}
                      className="flex cursor-not-allowed items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-neutral-300"
                    >
                      <Icon size={16} strokeWidth={1.75} />
                      {!collapsed && (
                        <>
                          <span className="truncate">{item.label}</span>
                          <span className="ml-auto mf-badge mf-badge-neutral">Soon</span>
                        </>
                      )}
                    </div>
                  );
                }
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    title={collapsed ? item.label : undefined}
                    className="relative flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm font-medium transition-colors"
                    style={{
                      color: active ? "var(--color-accent)" : "var(--color-ink-muted)",
                      background: active ? "var(--color-info-bg)" : "transparent",
                    }}
                  >
                    {active && (
                      <span
                        className="absolute left-0 top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-r"
                        style={{ background: "var(--color-accent)" }}
                      />
                    )}
                    <Icon size={16} strokeWidth={1.75} />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="border-t p-3 text-xs" style={{ borderColor: "var(--color-border)", color: "var(--color-ink-muted)" }}>
        {!collapsed && <div className="truncate font-medium" style={{ color: "var(--color-ink)" }}>{workspaceName}</div>}
      </div>
    </aside>
  );
}
