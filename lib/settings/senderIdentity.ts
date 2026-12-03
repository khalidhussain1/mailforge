import { db } from "@/lib/db";

export interface SenderIdentity {
  fromEmail: string;
  fromName: string;
  supportEmail: string;
}

const ENV_FROM_EMAIL = process.env.FROM_EMAIL ?? "no-reply@example.com";
const ENV_FROM_NAME = process.env.FROM_NAME ?? "MailForge";
const ENV_SUPPORT_EMAIL = process.env.SUPPORT_EMAIL ?? ENV_FROM_EMAIL;

/** A workspace's own sender identity (set on the Settings page) overrides the server-wide env defaults. */
export async function getSenderIdentity(workspaceId: string): Promise<SenderIdentity> {
  const workspace = await db.workspace.findUnique({
    where: { id: workspaceId },
    select: { fromEmail: true, fromName: true, supportEmail: true },
  });
  const fromEmail = workspace?.fromEmail || ENV_FROM_EMAIL;
  return {
    fromEmail,
    fromName: workspace?.fromName || ENV_FROM_NAME,
    supportEmail: workspace?.supportEmail || ENV_SUPPORT_EMAIL || fromEmail,
  };
}
