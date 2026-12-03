import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";
import { queueCampaign } from "@/lib/campaigns/queue";

/**
 * Queues a campaign for sending: resolves the segment into recipients now, but the
 * actual sending happens gradually in the worker loop (see scripts/worker.ts) so large
 * lists go out at a safe, warmed-up rate instead of all at once.
 */
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const campaign = await db.campaign.findFirst({ where: { id, workspaceId: workspace.id } });
  if (!campaign) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (campaign.status !== "DRAFT" && campaign.status !== "SCHEDULED") {
    return NextResponse.json({ error: `Campaign is already ${campaign.status}` }, { status: 409 });
  }

  const queued = await queueCampaign(campaign.id);
  return NextResponse.json({ queued });
}
