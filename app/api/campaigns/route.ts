import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";
import { getSuppressedEmailSet } from "@/lib/compliance";

const schema = z.object({
  name: z.string().min(1),
  templateId: z.string(),
  segmentId: z.string().optional(),
  scheduledAt: z.string().datetime().optional(),
  dailySendLimit: z.number().int().positive().optional(),
  /** Hand-picked recipients; when given, the campaign goes only to these contacts. */
  contactIds: z.array(z.string()).min(1).max(10000).optional(),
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

  if (body.data.contactIds && body.data.segmentId) {
    return NextResponse.json({ error: "Pick either a segment or specific contacts, not both." }, { status: 400 });
  }

  let pickedContactIds: string[] | undefined;
  if (body.data.contactIds) {
    const suppressed = await getSuppressedEmailSet(workspace.id);
    const picked = await db.contact.findMany({
      where: { workspaceId: workspace.id, id: { in: body.data.contactIds }, status: "SUBSCRIBED" },
      select: { id: true, email: true },
    });
    pickedContactIds = picked.filter((c) => !suppressed.has(c.email)).map((c) => c.id);
    if (pickedContactIds.length === 0) {
      return NextResponse.json(
        { error: "None of the selected contacts can receive email (unsubscribed, bounced, or not confirmed)." },
        { status: 400 },
      );
    }
  }

  const campaign = await db.campaign.create({
    data: {
      workspaceId: workspace.id,
      name: body.data.name,
      templateId: body.data.templateId,
      segmentId: body.data.segmentId,
      scheduledAt: body.data.scheduledAt ? new Date(body.data.scheduledAt) : undefined,
      dailySendLimit: body.data.dailySendLimit,
      status: body.data.scheduledAt ? "SCHEDULED" : "DRAFT",
      // Hand-picked recipients are stored up front; queueCampaign() then sends to only these.
      recipients: pickedContactIds ? { create: pickedContactIds.map((contactId) => ({ contactId })) } : undefined,
    },
  });
  return NextResponse.json({ campaign }, { status: 201 });
}
