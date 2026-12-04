import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";

const schema = z.object({
  name: z.string().min(1),
  templateId: z.string(),
  segmentId: z.string().optional(),
  scheduledAt: z.string().datetime().optional(),
  dailySendLimit: z.number().int().positive().optional(),
});

export async function GET() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const campaigns = await db.campaign.findMany({
    where: { workspaceId: workspace.id },
    orderBy: { createdAt: "desc" },
    include: { _count: { select: { recipients: true } } },
  });
  return NextResponse.json({ campaigns });
}

export async function POST(req: NextRequest) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = schema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  const campaign = await db.campaign.create({
    data: {
      workspaceId: workspace.id,
      name: body.data.name,
      templateId: body.data.templateId,
      segmentId: body.data.segmentId,
      scheduledAt: body.data.scheduledAt ? new Date(body.data.scheduledAt) : undefined,
      dailySendLimit: body.data.dailySendLimit,
      status: body.data.scheduledAt ? "SCHEDULED" : "DRAFT",
    },
  });
  return NextResponse.json({ campaign }, { status: 201 });
}
