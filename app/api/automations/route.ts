import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";

const stepSchema = z.object({
  order: z.number().int().min(0),
  type: z.enum(["SEND_EMAIL", "WAIT", "CONDITION", "ADD_TAG", "REMOVE_TAG", "WEBHOOK", "SMS", "JUMP"]),
  config: z.record(z.string(), z.unknown()),
  templateId: z.string().optional(),
});

const schema = z.object({
  name: z.string().min(1),
  trigger: z.enum(["SEGMENT_ENTRY", "TAG_ADDED", "CONTACT_CREATED", "CUSTOM_EVENT"]),
  triggerConfig: z.record(z.string(), z.unknown()),
  segmentId: z.string().optional(),
  steps: z.array(stepSchema).min(1),
});

export async function GET() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const automations = await db.automation.findMany({
    where: { workspaceId: workspace.id },
    orderBy: { createdAt: "desc" },
    include: { steps: { orderBy: { order: "asc" } }, _count: { select: { runs: true } } },
  });
  return NextResponse.json({ automations });
}

export async function POST(req: NextRequest) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = schema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  const automation = await db.automation.create({
    data: {
      workspaceId: workspace.id,
      name: body.data.name,
      trigger: body.data.trigger,
      triggerConfig: body.data.triggerConfig as Prisma.InputJsonValue,
      segmentId: body.data.segmentId,
      status: "DRAFT",
      steps: {
        create: body.data.steps.map((s) => ({ ...s, config: s.config as Prisma.InputJsonValue })),
      },
    },
    include: { steps: true },
  });
  return NextResponse.json({ automation }, { status: 201 });
}
