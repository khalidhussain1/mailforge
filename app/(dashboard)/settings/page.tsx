import { Mail, AlertTriangle } from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { SenderIdentityForm } from "@/components/SenderIdentityForm";

export default async function EmailSettingsPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;

  const envFromName = process.env.FROM_NAME ?? "MailForge";
  const envFromEmail = process.env.FROM_EMAIL ?? "no-reply@example.com";

  return (
    <div>
      <h1 className="mb-2 flex items-center gap-2 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>
        <Mail size={20} strokeWidth={2} style={{ color: "var(--color-accent)" }} />
        Email Settings
      </h1>
      <p className="mb-6 max-w-2xl text-sm" style={{ color: "var(--color-ink-muted)" }}>
        Controls what recipients see as the sender. Leave a field blank to use the server default shown as its placeholder.
      </p>

      <div className="mf-card mb-4 flex items-start gap-3 p-4" style={{ borderColor: "var(--color-warning)" }}>
        <AlertTriangle size={16} style={{ color: "var(--color-warning)" }} className="mt-0.5 shrink-0" />
        <p className="text-xs" style={{ color: "var(--color-ink)" }}>
          Changing the sender email to an address Brevo hasn&apos;t verified for this account will cause sends to fail.
          Verify new sender addresses in Brevo → Senders &amp; Domains before switching.
        </p>
      </div>

      <div className="mf-card max-w-lg p-4">
        <SenderIdentityForm
          defaultFromName={workspace.fromName ?? ""}
          defaultFromEmail={workspace.fromEmail ?? ""}
          defaultSupportEmail={workspace.supportEmail ?? ""}
          envFromName={envFromName}
          envFromEmail={envFromEmail}
        />
      </div>
    </div>
  );
}
