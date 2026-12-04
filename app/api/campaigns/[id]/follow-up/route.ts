import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";
import { getSuppressedEmailSet } from "@/lib/compliance";

/**
 * Creates and immediately queues a new campaign targeting everyone the original campaign
 * sent to who didn't click (and didn't bounce) — a one-click re-touch instead of manually
 * tagging/segmenting non-clickers. Recipients are inserted directly rather than going
 * through queueCampaign()'s segment resolution, since "non-clickers of a specific past
 * campaign" isn't something the general segment rule engine can express.
 */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const original = await db.campaign.findFirst({ where: { id, workspaceId: workspace.id } });
  if (!original) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (original.status !== "SENT") {
    return NextResponse.json({ error: "This campaign hasn't finished sending yet — wait until it's fully sent." }, { status: 409 });
  }

  const openFollowUp = await db.campaign.findFirst({
    where: { followUpOfId: original.id, status: { in: ["DRAFT", "SCHEDULED", "SENDING"] } },
  });
  if (openFollowUp) {
    return NextResponse.json({ error: "A follow-up for this campaign is already in progress." }, { status: 409 });
  }

  const nonClickers = await db.campaignRecipient.findMany({
    where: { campaignId: original.id, clickedAt: null, bouncedAt: null },
    select: { contactId: true },
  });

  const suppressed = await getSuppressedEmailSet(workspace.id);
  const contacts = await db.contact.findMany({
    where: { id: { in: nonClickers.map((r) => r.contactId) }, status: "SUBSCRIBED" },
  });
  const eligible = contacts.filter((c) => !suppressed.has(c.email));

  if (eligible.length === 0) {
    return NextResponse.json(
      { error: "Nobody eligible for a follow-up — everyone either clicked, unsubscribed, or bounced." },
      { status: 409 },
    );
  }

  const followUp = await db.campaign.create({
    data: {
      workspaceId: workspace.id,
      name: `${original.name} (follow-up)`,
      templateId: original.templateId,
      followUpOfId: original.id,
      dailySendLimit: original.dailySendLimit,
      status: "SENDING",
    },
  });
  await db.campaignRecipient.createMany({
    data: eligible.map((c) => ({ campaignId: followUp.id, contactId: c.id })),
    skipDuplicates: true,
  });

  return NextResponse.json({ campaign: followUp, queued: eligible.length }, { status: 201 });
}
