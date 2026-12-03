import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";

const conditionSchema = z.union([
  z.object({ kind: z.literal("attribute"), field: z.string(), op: z.string(), value: z.unknown().optional() }),
  z.object({ kind: z.literal("tag"), tagName: z.string() }),
  z.object({
    kind: z.literal("event_count"),
    eventType: z.string(),
    op: z.string(),
    value: z.number(),
    withinDays: z.number().optional(),
  }),
]);

const schema = z.object({
  name: z.string().min(1),
  rules: z.object({ match: z.enum(["all", "any"]), conditions: z.array(conditionSchema) }),
});

export async function GET() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const segments = await db.segment.findMany({ where: { workspaceId: workspace.id }, orderBy: { createdAt: "desc" } });
  return NextResponse.json({ segments });
}

export async function POST(req: NextRequest) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = schema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  const segment = await db.segment.create({
    data: { workspaceId: workspace.id, name: body.data.name, rules: body.data.rules as Prisma.InputJsonValue },
  });
  return NextResponse.json({ segment }, { status: 201 });
}
