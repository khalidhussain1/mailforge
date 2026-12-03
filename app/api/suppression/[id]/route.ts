import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";

export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const suppression = await db.suppression.findFirst({ where: { id, workspaceId: workspace.id } });
  if (!suppression) return NextResponse.json({ error: "Not found" }, { status: 404 });

  await db.suppression.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
