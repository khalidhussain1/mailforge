import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";

/**
 * Deletes a campaign and its recipient rows. Blocked while SENDING to avoid deleting a
 * campaign out from under the worker mid-send — pause isn't supported yet, so the only
 * safe move there is to let it finish (or run its course) before deleting.
 */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const campaign = await db.campaign.findFirst({ where: { id, workspaceId: workspace.id } });
  if (!campaign) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (campaign.status === "SENDING") {
    return NextResponse.json({ error: "This campaign is currently sending — wait for it to finish before deleting." }, { status: 409 });
  }

  await db.$transaction([
    db.campaignRecipient.deleteMany({ where: { campaignId: id } }),
    db.campaign.delete({ where: { id } }),
  ]);

  return NextResponse.json({ ok: true });
}
