import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";

const schema = z.object({ email: z.string().email() });

export async function GET() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const suppressions = await db.suppression.findMany({
    where: { workspaceId: workspace.id },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ suppressions });
}

export async function POST(req: NextRequest) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = schema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  const suppression = await db.suppression.upsert({
    where: { workspaceId_email: { workspaceId: workspace.id, email: body.data.email.toLowerCase() } },
    create: { workspaceId: workspace.id, email: body.data.email.toLowerCase(), reason: "MANUAL" },
    update: { reason: "MANUAL" },
  });

  // Keep the contact record itself in sync so campaigns/segments never target this address again.
  await db.contact.updateMany({
    where: { workspaceId: workspace.id, email: body.data.email.toLowerCase() },
    data: { status: "UNSUBSCRIBED" },
  });

  return NextResponse.json({ suppression }, { status: 201 });
}
