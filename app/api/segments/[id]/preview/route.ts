import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";
import { resolveSegmentContacts, type SegmentRules } from "@/lib/segmentation/engine";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const segment = await db.segment.findFirst({ where: { id, workspaceId: workspace.id } });
  if (!segment) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const contacts = await resolveSegmentContacts(workspace.id, segment.rules as unknown as SegmentRules);
  return NextResponse.json({
    count: contacts.length,
    sample: contacts.slice(0, 20).map((c) => ({ id: c.id, email: c.email, firstName: c.firstName })),
  });
}
