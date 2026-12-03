import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";
import { getEmailProvider } from "@/lib/email/provider";
import { personalizeEmail } from "@/lib/personalization/generate";
import { getSenderIdentity } from "@/lib/settings/senderIdentity";

const schema = z.object({ email: z.string().email() });

/**
 * Sends a campaign's current template to one address for review, bypassing suppression
 * (it's a deliberate manual test) and without creating a CampaignRecipient row or
 * analytics event — this must never count as a real send or show up in open/click stats.
 * Requires the address to already be a contact in this workspace so personalization has
 * real data to work with, rather than accepting arbitrary addresses as an open relay.
 */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = schema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  const { id } = await params;
  const campaign = await db.campaign.findFirst({ where: { id, workspaceId: workspace.id }, include: { template: true } });
  if (!campaign) return NextResponse.json({ error: "Campaign not found" }, { status: 404 });

  const contact = await db.contact.findUnique({
    where: { workspaceId_email: { workspaceId: workspace.id, email: body.data.email.toLowerCase() } },
  });
  if (!contact) {
    return NextResponse.json(
      { error: "That address isn't a contact in this workspace yet — add it as a contact first, then test-send to it." },
      { status: 404 },
    );
  }

  const identity = await getSenderIdentity(workspace.id);
  const { subject, html } = await personalizeEmail({
    subject: campaign.template.subject,
    html: campaign.template.htmlBody,
    aiPromptHint: campaign.template.aiPromptHint,
    contact,
  });

  try {
    await getEmailProvider().send({
      to: contact.email,
      toName: contact.firstName ?? undefined,
      fromEmail: identity.fromEmail,
      fromName: identity.fromName,
      subject: `[TEST] ${subject}`,
      html,
      listUnsubscribeHeader: `<mailto:${identity.supportEmail}>`,
    });
  } catch (err) {
    return NextResponse.json({ error: `Send failed: ${(err as Error).message}` }, { status: 502 });
  }

  return NextResponse.json({ ok: true });
}
