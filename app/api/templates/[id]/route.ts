import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";

/**
 * Deletes a template. Blocked if any campaign or automation step still references it —
 * a campaign's templateId is required, so deleting out from under one would either break
 * the FK or (if we cascaded) silently corrupt a real campaign's content. Safer to make the
 * user detach it first.
 */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const template = await db.emailTemplate.findFirst({ where: { id, workspaceId: workspace.id } });
  if (!template) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const [campaignCount, stepCount] = await Promise.all([
    db.campaign.count({ where: { templateId: id } }),
    db.automationStep.count({ where: { templateId: id } }),
  ]);

  if (campaignCount > 0 || stepCount > 0) {
    const parts = [];
    if (campaignCount > 0) parts.push(`${campaignCount} campaign(s)`);
    if (stepCount > 0) parts.push(`${stepCount} automation step(s)`);
    return NextResponse.json(
      { error: `Can't delete — still used by ${parts.join(" and ")}. Remove those first.` },
      { status: 409 },
    );
  }

  await db.emailTemplate.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
