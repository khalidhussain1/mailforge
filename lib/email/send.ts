import { db } from "@/lib/db";
import { getEmailProvider } from "@/lib/email/provider";
import { instrumentHtml, isSuppressed, listUnsubscribeHeader } from "@/lib/compliance";
import { personalizeEmail } from "@/lib/personalization/generate";
import { getSenderIdentity } from "@/lib/settings/senderIdentity";
import { addTag } from "@/lib/tags";

/**
 * Sends a single campaign email to one recipient, enforcing suppression rules and
 * recording delivery state + the EMAIL_SENT event that feeds analytics/segmentation.
 */
export async function sendCampaignEmail(recipientId: string): Promise<void> {
  const recipient = await db.campaignRecipient.findUniqueOrThrow({
    where: { id: recipientId },
    include: { contact: true, campaign: { include: { template: true } } },
  });

  if (await isSuppressed(recipient.campaign.workspaceId, recipient.contact.email)) {
    await db.campaignRecipient.update({ where: { id: recipientId }, data: { status: "UNSUBSCRIBED" } });
    return;
  }

  const identity = await getSenderIdentity(recipient.campaign.workspaceId);

  const { subject, html } = await personalizeEmail({
    subject: recipient.campaign.template.subject,
    html: recipient.campaign.template.htmlBody,
    aiPromptHint: recipient.campaign.template.aiPromptHint,
    contact: recipient.contact,
  });

  const instrumented = instrumentHtml(html, recipient.trackingToken, identity.supportEmail);

  try {
    await getEmailProvider().send({
      to: recipient.contact.email,
      toName: recipient.contact.firstName ?? undefined,
      fromEmail: identity.fromEmail,
      fromName: identity.fromName,
      subject,
      html: instrumented,
      listUnsubscribeHeader: listUnsubscribeHeader(recipient.trackingToken, identity.supportEmail),
      tags: [`campaign-recipient:${recipient.id}`],
    });

    await db.$transaction([
      db.campaignRecipient.update({
        where: { id: recipientId },
        data: { status: "SENT", sentAt: new Date() },
      }),
      db.event.create({
        data: {
          workspaceId: recipient.campaign.workspaceId,
          contactId: recipient.contactId,
          type: "EMAIL_SENT",
          metadata: { campaignId: recipient.campaignId },
        },
      }),
    ]);

    // So which campaigns a contact has received is visible at a glance (contacts list/detail
    // tags) and filterable as a segment condition, without opening every contact individually.
    await addTag(recipient.campaign.workspaceId, recipient.contactId, `Sent: ${recipient.campaign.name}`);
  } catch (err) {
    console.error(`Failed to send to ${recipient.contact.email}:`, err);
    await db.campaignRecipient.update({ where: { id: recipientId }, data: { status: "FAILED" } });
  }
}

/** Sends one automation step's email directly to a contact (not tied to a Campaign row). */
export async function sendAutomationEmail(automationRunId: string, contactId: string, templateId: string): Promise<void> {
  const [contact, template] = await Promise.all([
    db.contact.findUniqueOrThrow({ where: { id: contactId } }),
    db.emailTemplate.findUniqueOrThrow({ where: { id: templateId } }),
  ]);

  if (await isSuppressed(template.workspaceId, contact.email)) return;

  const identity = await getSenderIdentity(template.workspaceId);
  const log = await db.automationEmailLog.create({ data: { automationRunId, contactId } });
  const trackingToken = log.trackingToken;

  const { subject, html } = await personalizeEmail({
    subject: template.subject,
    html: template.htmlBody,
    aiPromptHint: template.aiPromptHint,
    contact,
  });
  const instrumented = instrumentHtml(html, trackingToken, identity.supportEmail);

  await getEmailProvider().send({
    to: contact.email,
    toName: contact.firstName ?? undefined,
    fromEmail: identity.fromEmail,
    fromName: identity.fromName,
    subject,
    html: instrumented,
    listUnsubscribeHeader: listUnsubscribeHeader(trackingToken, identity.supportEmail),
    tags: [`automation-log:${log.id}`],
  });

  await db.event.create({
    data: { workspaceId: template.workspaceId, contactId, type: "EMAIL_SENT", metadata: { templateId } },
  });
}
