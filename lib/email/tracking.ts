import { db } from "@/lib/db";

/** A tracking token can belong to a campaign recipient or an automation email log. */
async function resolveToken(token: string) {
  const campaignRecipient = await db.campaignRecipient.findUnique({
    where: { trackingToken: token },
    include: { campaign: true },
  });
  if (campaignRecipient) {
    return { kind: "campaign" as const, workspaceId: campaignRecipient.campaign.workspaceId, record: campaignRecipient };
  }
  const automationLog = await db.automationEmailLog.findUnique({
    where: { trackingToken: token },
    include: { run: { include: { automation: true } } },
  });
  if (automationLog) {
    return { kind: "automation" as const, workspaceId: automationLog.run.automation.workspaceId, record: automationLog };
  }
  return null;
}

/**
 * A click can only happen if the email was actually opened/rendered, so it always
 * implies an open too. This is the ONLY way an "open" is ever recorded — there is no
 * open-tracking pixel, since Gmail/Apple Mail auto-fetch images for every received
 * message regardless of whether a human opens it, making pixel-based opens meaningless.
 * A click is never a false positive, so it's the sole open signal this app reports.
 */
export async function recordClick(token: string): Promise<void> {
  const resolved = await resolveToken(token);
  if (!resolved) return;
  const now = new Date();

  if (resolved.kind === "campaign") {
    const r = resolved.record;
    await db.campaignRecipient.update({
      where: { id: r.id },
      data: { clickedAt: r.clickedAt ?? now, openedAt: r.openedAt ?? now, status: "CLICKED" },
    });
    await db.event.create({ data: { workspaceId: resolved.workspaceId, contactId: r.contactId, type: "EMAIL_CLICKED" } });
    if (!r.openedAt) {
      await db.event.create({ data: { workspaceId: resolved.workspaceId, contactId: r.contactId, type: "EMAIL_OPENED" } });
    }
  } else {
    const r = resolved.record;
    await db.automationEmailLog.update({
      where: { id: r.id },
      data: { clickedAt: r.clickedAt ?? now, openedAt: r.openedAt ?? now },
    });
    await db.event.create({ data: { workspaceId: resolved.workspaceId, contactId: r.contactId, type: "EMAIL_CLICKED" } });
    if (!r.openedAt) {
      await db.event.create({ data: { workspaceId: resolved.workspaceId, contactId: r.contactId, type: "EMAIL_OPENED" } });
    }
  }
}

/** Returns the contact + workspace behind a token, used by the unsubscribe route. */
export async function contactForToken(token: string): Promise<{ contactId: string; workspaceId: string; email: string } | null> {
  const resolved = await resolveToken(token);
  if (!resolved) return null;
  const contact = await db.contact.findUniqueOrThrow({ where: { id: resolved.record.contactId } });
  return { contactId: contact.id, workspaceId: resolved.workspaceId, email: contact.email };
}
