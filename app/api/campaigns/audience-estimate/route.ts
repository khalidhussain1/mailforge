import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";
import { resolveSegmentContacts, type SegmentRules } from "@/lib/segmentation/engine";
import { getSuppressedEmailSet } from "@/lib/compliance";

/** Live estimate of who a campaign would actually reach right now — used by the campaign form before sending. */
export async function GET(req: NextRequest) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const segmentId = new URL(req.url).searchParams.get("segmentId");

  const contacts = segmentId
    ? await resolveSegmentContacts(
        workspace.id,
        (await db.segment.findFirstOrThrow({ where: { id: segmentId, workspaceId: workspace.id } })).rules as unknown as SegmentRules,
      )
    : await db.contact.findMany({ where: { workspaceId: workspace.id, status: "SUBSCRIBED" } });

  const suppressed = await getSuppressedEmailSet(workspace.id);

  let eligible = 0;
  let excludedUnsubscribed = 0;
  let excludedSuppressed = 0;
  for (const contact of contacts) {
    if (contact.status !== "SUBSCRIBED") {
      excludedUnsubscribed++;
      continue;
    }
    if (suppressed.has(contact.email)) {
      excludedSuppressed++;
      continue;
    }
    eligible++;
  }

  return NextResponse.json({ eligible, excludedUnsubscribed, excludedSuppressed, total: contacts.length });
}
