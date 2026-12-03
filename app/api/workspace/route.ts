import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";

const emailOrEmpty = z.union([z.string().email(), z.literal("")]);
const schema = z.object({
  name: z.string().min(1).max(100).optional(),
  fromName: z.string().max(100).optional().nullable(),
  fromEmail: emailOrEmpty.optional().nullable(),
  supportEmail: emailOrEmpty.optional().nullable(),
});

/**
 * Updates workspace-level settings. Only fields actually present in the request body are
 * changed — a General Settings save that sends just `name` must not wipe out sender
 * identity fields set from the Email Settings page, and vice versa.
 */
export async function PATCH(req: NextRequest) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const raw = await req.json();
  const body = schema.safeParse(raw);
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  const data: Prisma.WorkspaceUpdateInput = {};
  if ("name" in raw) data.name = body.data.name;
  if ("fromName" in raw) data.fromName = body.data.fromName || null;
  if ("fromEmail" in raw) data.fromEmail = body.data.fromEmail || null;
  if ("supportEmail" in raw) data.supportEmail = body.data.supportEmail || null;

  const updated = await db.workspace.update({ where: { id: workspace.id }, data });
  return NextResponse.json({ workspace: updated });
}
