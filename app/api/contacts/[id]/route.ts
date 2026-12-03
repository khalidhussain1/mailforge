import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";

const schema = z.object({ companyId: z.string().nullable() });

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const contact = await db.contact.findFirst({ where: { id, workspaceId: workspace.id } });
  if (!contact) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const body = schema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  if (body.data.companyId) {
    const company = await db.company.findFirst({ where: { id: body.data.companyId, workspaceId: workspace.id } });
    if (!company) return NextResponse.json({ error: "Company not found" }, { status: 404 });
  }

  const updated = await db.contact.update({ where: { id }, data: { companyId: body.data.companyId } });
  return NextResponse.json({ contact: updated });
}
