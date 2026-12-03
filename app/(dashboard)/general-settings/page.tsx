import { Settings } from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { WorkspaceNameForm } from "@/components/WorkspaceNameForm";

export default async function GeneralSettingsPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;

  return (
    <div>
      <h1 className="mb-6 flex items-center gap-2 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>
        <Settings size={20} strokeWidth={2} style={{ color: "var(--color-accent)" }} />
        General Settings
      </h1>

      <div className="mf-card max-w-lg p-4">
        <WorkspaceNameForm defaultName={workspace.name} />
      </div>
    </div>
  );
}
