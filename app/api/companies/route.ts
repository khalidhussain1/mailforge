import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";

const schema = z.object({ name: z.string().min(1).max(100), domain: z.string().max(200).optional() });

export async function GET() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const companies = await db.company.findMany({
    where: { workspaceId: workspace.id },
    orderBy: { name: "asc" },
    include: { _count: { select: { contacts: true } } },
  });
  return NextResponse.json({ companies });
}

export async function POST(req: NextRequest) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = schema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  const existing = await db.company.findUnique({ where: { workspaceId_name: { workspaceId: workspace.id, name: body.data.name } } });
  if (existing) return NextResponse.json({ error: "A company with that name already exists" }, { status: 409 });

  const company = await db.company.create({
    data: { workspaceId: workspace.id, name: body.data.name, domain: body.data.domain || undefined },
  });
  return NextResponse.json({ company }, { status: 201 });
}
