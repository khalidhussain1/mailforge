import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { triggerCustomEvent, triggerSegmentEntry } from "@/lib/automation/engine";

const schema = z.object({
  email: z.string().email(),
  type: z.enum(["PAGE_VISIT", "PURCHASE", "CUSTOM"]),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

/**
 * Multi-channel ingestion point: call this from your website, chat widget, or any
 * other touchpoint (server-side, with the workspace's API key) to feed real behavior
 * into segmentation and automation triggers. Auth is a workspace API key, not a
 * cookie session, since callers here are other servers/scripts, not a logged-in user.
 */
export async function POST(req: NextRequest) {
  const apiKey = req.headers.get("x-api-key");
  if (!apiKey) return NextResponse.json({ error: "Missing x-api-key header" }, { status: 401 });

  const workspace = await db.workspace.findUnique({ where: { apiKey } });
  if (!workspace) return NextResponse.json({ error: "Invalid API key" }, { status: 401 });

  const body = schema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  const contact = await db.contact.findUnique({
    where: { workspaceId_email: { workspaceId: workspace.id, email: body.data.email } },
  });
  if (!contact) return NextResponse.json({ error: "Unknown contact for this workspace" }, { status: 404 });

  await db.event.create({
    data: {
      workspaceId: workspace.id,
      contactId: contact.id,
      type: body.data.type,
      metadata: (body.data.metadata ?? {}) as Prisma.InputJsonValue,
    },
  });

  await triggerCustomEvent(workspace.id, contact.id, body.data.type);
  await triggerSegmentEntry(workspace.id, contact.id);

  return NextResponse.json({ ok: true });
}
