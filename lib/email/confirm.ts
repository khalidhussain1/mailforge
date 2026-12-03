import type { Contact } from "@prisma/client";
import { db } from "@/lib/db";
import { getEmailProvider } from "@/lib/email/provider";
import { baseUrl } from "@/lib/compliance";
import { getSenderIdentity } from "@/lib/settings/senderIdentity";

export async function sendConfirmationEmail(contact: Contact): Promise<void> {
  const identity = await getSenderIdentity(contact.workspaceId);
  await getEmailProvider().send({
    to: contact.email,
    toName: contact.firstName ?? undefined,
    fromEmail: identity.fromEmail,
    fromName: identity.fromName,
    subject: "Please confirm your subscription",
    html: `<p>Click to confirm you want to receive emails from us:</p><p><a href="${baseUrl()}/api/contacts/confirm/${contact.confirmToken}">Confirm subscription</a></p>`,
    listUnsubscribeHeader: `<mailto:${identity.supportEmail}>`,
  });
  await db.contact.update({ where: { id: contact.id }, data: { confirmationSentAt: new Date() } });
}
