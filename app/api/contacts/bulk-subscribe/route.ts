import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";
import { triggerContactCreated, triggerSegmentEntry } from "@/lib/automation/engine";

export const maxDuration = 60;

/** Marks every non-subscribed contact in the workspace as SUBSCRIBED, one by one, with the
 * same side effects as the single-contact PATCH route (clear confirmToken, fire the
 * SUBSCRIBED event, run automation entry triggers) so behavior stays consistent either way. */
export async function POST() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const contacts = await db.contact.findMany({
    where: { workspaceId: workspace.id, status: { not: "SUBSCRIBED" } },
    select: { id: true },
  });

  for (const contact of contacts) {
    await db.contact.update({
      where: { id: contact.id },
      data: { status: "SUBSCRIBED", confirmToken: null },
    });
    await db.event.create({ data: { workspaceId: workspace.id, contactId: contact.id, type: "SUBSCRIBED" } });
    await triggerContactCreated(workspace.id, contact.id);
    await triggerSegmentEntry(workspace.id, contact.id);
  }

  return NextResponse.json({ updated: contacts.length });
}
