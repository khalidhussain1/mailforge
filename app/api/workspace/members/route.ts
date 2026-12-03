import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";

const schema = z.object({ email: z.string().email(), role: z.enum(["OWNER", "MEMBER"]) });

export async function GET() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const members = await db.workspaceMember.findMany({
    where: { workspaceId: workspace.id },
    include: { user: { select: { id: true, email: true, name: true } } },
    orderBy: { createdAt: "asc" },
  });
  return NextResponse.json({ members });
}

/**
 * Adds an existing MailForge user to this workspace. There's no invite-email flow — the
 * person must already have an account under the given email; this just grants them access
 * to this workspace rather than pretending to send an invite that doesn't exist.
 */
export async function POST(req: NextRequest) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = schema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  const user = await db.user.findUnique({ where: { email: body.data.email } });
  if (!user) {
    return NextResponse.json(
      { error: "No MailForge account exists with that email yet — ask them to sign up first, then add them here." },
      { status: 404 },
    );
  }

  const existing = await db.workspaceMember.findUnique({
    where: { workspaceId_userId: { workspaceId: workspace.id, userId: user.id } },
  });
  if (existing) return NextResponse.json({ error: "That person is already a member of this workspace." }, { status: 409 });

  const member = await db.workspaceMember.create({
    data: { workspaceId: workspace.id, userId: user.id, role: body.data.role },
    include: { user: { select: { id: true, email: true, name: true } } },
  });
  return NextResponse.json({ member }, { status: 201 });
}
