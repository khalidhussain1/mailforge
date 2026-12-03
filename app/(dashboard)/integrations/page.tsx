import { Plug } from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { getBrevoAccountInfo } from "@/lib/deliverability/brevoAccount";
import { CopyableCode } from "@/components/CopyableCode";
import { ApiKeyReveal } from "@/components/ApiKeyReveal";

export default async function IntegrationsPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;

  const brevoAccount = await getBrevoAccountInfo();
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  const webhookUrl = `${appUrl}/api/webhooks/brevo?workspaceId=${workspace.id}&secret=${workspace.apiKey}`;
  const eventsCurl = `curl -X POST ${appUrl}/api/events \\
  -H "content-type: application/json" \\
  -H "x-api-key: ${workspace.apiKey}" \\
  -d '{"email":"customer@example.com","type":"PURCHASE","metadata":{"amount":49.99}}'`;

  return (
    <div>
      <h1 className="mb-2 flex items-center gap-2 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>
        <Plug size={20} strokeWidth={2} style={{ color: "var(--color-accent)" }} />
        Integrations
      </h1>
      <p className="mb-6 max-w-2xl text-sm" style={{ color: "var(--color-ink-muted)" }}>
        Every integration below is real and already working — nothing here is a placeholder. There is no
        marketplace of pre-built third-party connectors (that would require paid partnerships this project
        doesn&apos;t have), but every piece of MailForge is reachable over plain HTTP, so it connects to anything
        that can make a web request — your own website, a chat widget, Zapier/Make, or a script.
      </p>

      <div className="flex flex-col gap-4">
        <div className="mf-card p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold" style={{ color: "var(--color-ink)" }}>Brevo — email sending</h2>
            <span className={`mf-badge ${brevoAccount.connected ? "mf-badge-success" : "mf-badge-error"}`}>
              {brevoAccount.connected ? "Connected" : "Not connected"}
            </span>
          </div>
          <p className="mb-3 text-xs" style={{ color: "var(--color-ink-muted)" }}>
            {brevoAccount.connected
              ? `Sending as ${brevoAccount.email ?? "this account"}. Full status and deliverability checks are on the Deliverability page.`
              : brevoAccount.error}
          </p>
          <div className="mb-1 text-xs font-medium" style={{ color: "var(--color-ink-muted)" }}>
            Bounce / spam-complaint webhook — paste this into Brevo → Transactional → Settings → Webhooks.
            This URL contains a secret — unlike your public signup link, don&apos;t share it.
          </div>
          <CopyableCode value={webhookUrl} />
        </div>

        <div className="mf-card p-4">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="text-sm font-semibold" style={{ color: "var(--color-ink)" }}>Events API — multi-channel ingestion</h2>
            <span className="mf-badge mf-badge-success">Active</span>
          </div>
          <p className="mb-3 text-xs" style={{ color: "var(--color-ink-muted)" }}>
            Send events from anywhere (your website, a Zapier webhook, a chat widget, a POS system) into MailForge
            using this workspace&apos;s API key. Events feed segmentation (e.g. &quot;purchased in last 30 days&quot;) and
            automation triggers in real time.
          </p>
          <div className="mb-1 text-xs font-medium" style={{ color: "var(--color-ink-muted)" }}>Your workspace API key:</div>
          <div className="mb-3">
            <ApiKeyReveal apiKey={workspace.apiKey} />
          </div>
          <div className="mb-1 text-xs font-medium" style={{ color: "var(--color-ink-muted)" }}>Example:</div>
          <CopyableCode value={eventsCurl} multiline />
        </div>

        <div className="mf-card p-4" style={{ opacity: 0.7 }}>
          <h2 className="mb-1 text-sm font-semibold" style={{ color: "var(--color-ink)" }}>SMS, WhatsApp, native social posting</h2>
          <p className="text-xs" style={{ color: "var(--color-ink-muted)" }}>
            Not built. These require a paid provider (Twilio, Meta API access, etc.) — out of scope for a
            no-budget setup. The links you put in your email templates (Facebook/Instagram/Telegram) already
            drive traffic to those channels without needing a paid API.
          </p>
        </div>
      </div>
    </div>
  );
}
