import { FormInput } from "lucide-react";
import { getCurrentWorkspace } from "@/lib/auth";
import { db } from "@/lib/db";
import { baseUrl } from "@/lib/compliance";
import { CopyableCode } from "@/components/CopyableCode";

export default async function FormsPage() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return null;

  const formUrl = `${baseUrl()}/f/${workspace.id}`;
  const embedSnippet = `<iframe src="${formUrl}" style="width:100%;max-width:400px;height:320px;border:none"></iframe>`;

  const [totalFromForm, confirmedFromForm] = await Promise.all([
    db.contact.count({ where: { workspaceId: workspace.id, source: "public_form" } }),
    db.contact.count({ where: { workspaceId: workspace.id, source: "public_form", status: "SUBSCRIBED" } }),
  ]);

  return (
    <div>
      <h1 className="mb-2 flex items-center gap-2 text-xl font-semibold" style={{ color: "var(--color-ink)" }}>
        <FormInput size={20} strokeWidth={2} style={{ color: "var(--color-accent)" }} />
        Forms &amp; Signup
      </h1>
      <p className="mb-6 max-w-2xl text-sm" style={{ color: "var(--color-ink-muted)" }}>
        A real, working public signup page — share the link anywhere (your Facebook/Instagram bio, a Telegram
        post, a QR code) to grow your list beyond your existing contacts. New signups still go through double
        opt-in, same as every other way contacts enter MailForge.
      </p>

      <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4">
        <div className="mf-card p-4">
          <div className="text-xl font-semibold" style={{ color: "var(--color-ink)" }}>{totalFromForm}</div>
          <div className="text-xs" style={{ color: "var(--color-ink-muted)" }}>Signups via this form</div>
        </div>
        <div className="mf-card p-4">
          <div className="text-xl font-semibold" style={{ color: "var(--color-ink)" }}>{confirmedFromForm}</div>
          <div className="text-xs" style={{ color: "var(--color-ink-muted)" }}>Confirmed subscribers</div>
        </div>
      </div>

      <div className="mf-card mb-4 p-4">
        <div className="mb-1 text-xs font-medium" style={{ color: "var(--color-ink-muted)" }}>Shareable link</div>
        <CopyableCode value={formUrl} />
      </div>

      <div className="mf-card p-4">
        <div className="mb-1 text-xs font-medium" style={{ color: "var(--color-ink-muted)" }}>Embed on your own website</div>
        <CopyableCode value={embedSnippet} multiline />
      </div>
    </div>
  );
}
