import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";
import { triggerContactCreated, triggerSegmentEntry } from "@/lib/automation/engine";

const schema = z.object({
  companyId: z.string().nullable().optional(),
  status: z.enum(["SUBSCRIBED", "UNSUBSCRIBED"]).optional(),
});

/**
 * Only fields actually present in the request body are changed — a status change must
 * not accidentally clear companyId, and vice versa.
 */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;
  const contact = await db.contact.findFirst({ where: { id, workspaceId: workspace.id } });
  if (!contact) return NextResponse.json({ error: "Not found" }, { status: 404 });

  const raw = await req.json();
  const body = schema.safeParse(raw);
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  if ("companyId" in raw && body.data.companyId) {
    const company = await db.company.findFirst({ where: { id: body.data.companyId, workspaceId: workspace.id } });
    if (!company) return NextResponse.json({ error: "Company not found" }, { status: 404 });
  }

  const data: Prisma.ContactUncheckedUpdateInput = {};
  if ("companyId" in raw) data.companyId = body.data.companyId;

  if (body.data.status === "SUBSCRIBED" && contact.status !== "SUBSCRIBED") {
    data.status = "SUBSCRIBED";
    data.confirmToken = null;
    await db.event.create({ data: { workspaceId: workspace.id, contactId: contact.id, type: "SUBSCRIBED" } });
  } else if (body.data.status === "UNSUBSCRIBED" && contact.status !== "UNSUBSCRIBED") {
    data.status = "UNSUBSCRIBED";
    await db.event.create({ data: { workspaceId: workspace.id, contactId: contact.id, type: "UNSUBSCRIBED" } });
  }

  const updated = await db.contact.update({ where: { id }, data });

  if (body.data.status === "SUBSCRIBED") {
    await triggerContactCreated(workspace.id, contact.id);
    await triggerSegmentEntry(workspace.id, contact.id);
  }

  return NextResponse.json({ contact: updated });
}
