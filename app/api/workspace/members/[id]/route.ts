import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser, getCurrentWorkspace } from "@/lib/auth";

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  const workspace = await getCurrentWorkspace();
  if (!user || !workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const target = await db.workspaceMember.findFirst({ where: { id, workspaceId: workspace.id } });
  if (!target) return NextResponse.json({ error: "Not found" }, { status: 404 });

  if (target.role === "OWNER") {
    const ownerCount = await db.workspaceMember.count({ where: { workspaceId: workspace.id, role: "OWNER" } });
    if (ownerCount <= 1) {
      return NextResponse.json({ error: "Can't remove the last owner of a workspace." }, { status: 409 });
    }
  }

  await db.workspaceMember.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
