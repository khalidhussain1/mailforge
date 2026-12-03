import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { hashPassword, setSessionCookie } from "@/lib/auth";
import { rateLimit } from "@/lib/security/rateLimit";

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().optional(),
  workspaceName: z.string().min(1),
});

export async function POST(req: NextRequest) {
  if (!rateLimit(req, "signup", 10, 15 * 60_000)) {
    return NextResponse.json({ error: "Too many signup attempts. Try again later." }, { status: 429 });
  }

  const body = schema.safeParse(await req.json());
  if (!body.success) {
    return NextResponse.json({ error: body.error.flatten() }, { status: 400 });
  }
  const { email, password, name, workspaceName } = body.data;

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    return NextResponse.json({ error: "Email already registered" }, { status: 409 });
  }

  const passwordHash = await hashPassword(password);
  const user = await db.user.create({ data: { email, passwordHash, name } });
  const workspace = await db.workspace.create({
    data: { name: workspaceName, members: { create: { userId: user.id, role: "OWNER" } } },
  });

  await setSessionCookie(user.id);
  return NextResponse.json({ userId: user.id, workspaceId: workspace.id }, { status: 201 });
}
