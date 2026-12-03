import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";

const schema = z.object({ status: z.enum(["DRAFT", "ACTIVE", "PAUSED"]) });

export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { id } = await params;
  const automation = await db.automation.findFirst({
    where: { id, workspaceId: workspace.id },
    include: { steps: { orderBy: { order: "asc" } } },
  });
  if (!automation) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ automation });
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = schema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  const { id } = await params;
  const automation = await db.automation.findFirst({ where: { id, workspaceId: workspace.id } });
  if (!automation) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const updated = await db.automation.update({ where: { id }, data: { status: body.data.status } });
  return NextResponse.json({ automation: updated });
}
