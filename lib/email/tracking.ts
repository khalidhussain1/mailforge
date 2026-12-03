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

export async function recordOpen(token: string): Promise<void> {
  const resolved = await resolveToken(token);
  if (!resolved) return;

  if (resolved.kind === "campaign") {
    const r = resolved.record;
    await db.campaignRecipient.update({
      where: { id: r.id },
      data: { openedAt: r.openedAt ?? new Date(), status: r.status === "CLICKED" ? r.status : "OPENED" },
    });
    await db.event.create({ data: { workspaceId: resolved.workspaceId, contactId: r.contactId, type: "EMAIL_OPENED" } });
  } else {
    const r = resolved.record;
    await db.automationEmailLog.update({ where: { id: r.id }, data: { openedAt: r.openedAt ?? new Date() } });
    await db.event.create({ data: { workspaceId: resolved.workspaceId, contactId: r.contactId, type: "EMAIL_OPENED" } });
  }
}

/**
 * A click can only happen if the email was actually opened/rendered, so it always
 * implies an open too — this matters because the open-tracking pixel is frequently
 * blocked by email clients by default, undercounting opens, while a click is never a
 * false negative.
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
