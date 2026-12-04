import { redirect } from "next/navigation";
import { getCurrentUser, getCurrentWorkspace } from "@/lib/auth";
import { Sidebar } from "@/components/Sidebar";
import { UserMenu } from "@/components/UserMenu";
import { CommandPalette } from "@/components/CommandPalette";
import { Toaster } from "@/components/Toaster";
import { ConfirmDialogHost } from "@/components/ConfirmDialogHost";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const workspace = await getCurrentWorkspace();

  return (
    <div className="flex min-h-screen">
      <Sidebar workspaceName={workspace?.name ?? ""} />
      <div className="flex min-w-0 flex-1 flex-col">
        <header
          className="flex h-14 shrink-0 items-center justify-between border-b px-6"
          style={{ borderColor: "var(--color-border)", background: "var(--color-surface)" }}
        >
          <span className="text-sm font-medium" style={{ color: "var(--color-ink-muted)" }}>
            {workspace?.name}
          </span>
          <div className="flex items-center gap-4">
            <span className="hidden items-center gap-1 text-xs sm:flex" style={{ color: "var(--color-ink-faint)" }}>
              Press <kbd className="rounded border px-1 py-0.5" style={{ borderColor: "var(--color-border)" }}>⌘K</kbd> to search
            </span>
            <UserMenu name={user.name ?? user.email} email={user.email} />
          </div>
        </header>
        <main className="flex-1 p-8">{children}</main>
      </div>
      <CommandPalette />
      <Toaster />
      <ConfirmDialogHost />
    </div>
  );
}
