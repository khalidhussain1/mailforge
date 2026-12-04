import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { suppress } from "@/lib/compliance";
import type { ContactStatus, EventType } from "@prisma/client";

const EVENT_TO_STATUS: Record<string, { contactStatus: ContactStatus; reason: "BOUNCED" | "COMPLAINED" | "UNSUBSCRIBED"; eventType: EventType }> = {
  hard_bounce: { contactStatus: "BOUNCED", reason: "BOUNCED", eventType: "EMAIL_BOUNCED" },
  soft_bounce: { contactStatus: "BOUNCED", reason: "BOUNCED", eventType: "EMAIL_BOUNCED" },
  spam: { contactStatus: "COMPLAINED", reason: "COMPLAINED", eventType: "EMAIL_COMPLAINED" },
  unsubscribed: { contactStatus: "UNSUBSCRIBED", reason: "UNSUBSCRIBED", eventType: "UNSUBSCRIBED" },
};

/** Pulls the id we tagged the message with at send time (see lib/email/send.ts) back out of a
 * Brevo webhook event's echoed `tags` array, e.g. "campaign-recipient:abc123". */
function findTag(tags: unknown, prefix: string): string | undefined {
  if (!Array.isArray(tags)) return undefined;
  const match = tags.find((t): t is string => typeof t === "string" && t.startsWith(prefix));
  return match?.slice(prefix.length);
}

/**
 * Brevo transactional webhook (configure in Brevo dashboard to POST here with
 * ?workspaceId=<id>&secret=<workspace apiKey> appended — see the exact URL on the
 * Integrations page). Requires the secret because this endpoint is otherwise an open
 * door: anyone who learns a workspaceId could POST fake bounce/complaint/unsubscribe
 * events and get arbitrary addresses suppressed. The secret reuses the workspace's
 * existing apiKey rather than adding a second credential to manage.
 * Handles bounce/complaint/unsubscribe events so suppression stays accurate, and records
 * the EMAIL_BOUNCED/EMAIL_COMPLAINED/UNSUBSCRIBED events the Deliverability Center and
 * segment builder read — without this, those would always show zero even with real
 * bounces happening. https://developers.brevo.com/docs/transactional-webhooks
 */
export async function POST(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const workspaceId = searchParams.get("workspaceId");
  const secret = searchParams.get("secret");
  if (!workspaceId || !secret) return NextResponse.json({ error: "Missing workspaceId or secret" }, { status: 400 });

  const workspace = await db.workspace.findUnique({ where: { id: workspaceId }, select: { apiKey: true } });
  if (!workspace || workspace.apiKey !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payload = await req.json();
  const events = Array.isArray(payload) ? payload : [payload];

  for (const event of events) {
    const email = event.email as string | undefined;
    const type = event.event as string | undefined;
    if (!email || !type) continue;

    const mapped = EVENT_TO_STATUS[type];
    if (!mapped) continue;

    // Correlate back to the exact send this event is about, so a contact who's in several
    // campaigns gets the right CampaignRecipient flagged instead of a guess by email alone.
    const campaignRecipientId = findTag(event.tags, "campaign-recipient:");
    const automationLogId = findTag(event.tags, "automation-log:");

    let contactId: string | undefined;

    if (campaignRecipientId) {
      const recipient = await db.campaignRecipient.findUnique({ where: { id: campaignRecipientId } });
      if (recipient) {
        contactId = recipient.contactId;
        if (mapped.reason === "BOUNCED") {
          await db.campaignRecipient.update({ where: { id: recipient.id }, data: { status: "BOUNCED", bouncedAt: new Date() } });
        } else if (mapped.reason === "COMPLAINED") {
          await db.campaignRecipient.update({ where: { id: recipient.id }, data: { status: "COMPLAINED" } });
        } else {
          await db.campaignRecipient.update({ where: { id: recipient.id }, data: { status: "UNSUBSCRIBED" } });
        }
      }
    } else if (automationLogId) {
      const log = await db.automationEmailLog.findUnique({ where: { id: automationLogId } });
      if (log) contactId = log.contactId;
    }

    if (!contactId) {
      // Fallback for messages sent before tagging existed, or anything untagged: best-effort
      // match by address, still enough to suppress and mark the contact correctly.
      const contact = await db.contact.findFirst({ where: { workspaceId, email } });
      contactId = contact?.id;
    }

    await suppress(workspaceId, email, mapped.reason);
    await db.contact.updateMany({ where: { workspaceId, email }, data: { status: mapped.contactStatus } });

    if (contactId) {
      await db.event.create({ data: { workspaceId, contactId, type: mapped.eventType } });
    }
  }

  return NextResponse.json({ ok: true });
}
