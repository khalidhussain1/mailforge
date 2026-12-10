import { db } from "@/lib/db";
import { getSuppressedEmailSet } from "@/lib/compliance";
import { resolveSegmentContacts, type SegmentRules } from "@/lib/segmentation/engine";

/** Resolves a campaign's segment into recipients and flips it to SENDING; actual sends happen in the worker. */
export async function queueCampaign(campaignId: string): Promise<number> {
  const campaign = await db.campaign.findUniqueOrThrow({ where: { id: campaignId } });

  // Hand-picked campaigns already have their recipients; only drop any who became
  // ineligible since the campaign was created, instead of adding the whole list.
  const preselected = await db.campaignRecipient.findMany({
    where: { campaignId },
    select: { id: true, contact: { select: { email: true, status: true } } },
  });
  if (preselected.length > 0) {
    const suppressed = await getSuppressedEmailSet(campaign.workspaceId);
    const ineligible = preselected
      .filter((r) => r.contact.status !== "SUBSCRIBED" || suppressed.has(r.contact.email))
      .map((r) => r.id);
    await db.$transaction([
      db.campaignRecipient.deleteMany({ where: { id: { in: ineligible } } }),
      db.campaign.update({ where: { id: campaign.id }, data: { status: "SENDING" } }),
    ]);
    return preselected.length - ineligible.length;
  }

  const contacts = campaign.segmentId
    ? await resolveSegmentContacts(
        campaign.workspaceId,
        (await db.segment.findUniqueOrThrow({ where: { id: campaign.segmentId } })).rules as unknown as SegmentRules,
      )
    : await db.contact.findMany({ where: { workspaceId: campaign.workspaceId, status: "SUBSCRIBED" } });

  const suppressed = await getSuppressedEmailSet(campaign.workspaceId);
  const eligible = [];
  for (const contact of contacts) {
    if (contact.status !== "SUBSCRIBED") continue;
    if (suppressed.has(contact.email)) continue;
    eligible.push(contact);
  }

  await db.$transaction([
    db.campaignRecipient.createMany({
      data: eligible.map((c) => ({ campaignId: campaign.id, contactId: c.id })),
      skipDuplicates: true,
    }),
    db.campaign.update({ where: { id: campaign.id }, data: { status: "SENDING" } }),
  ]);

  return eligible.length;
}
