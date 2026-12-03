import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { setSessionCookie, verifyPassword } from "@/lib/auth";
import { rateLimit } from "@/lib/security/rateLimit";

const schema = z.object({ email: z.string().email(), password: z.string() });

// A real bcrypt hash of an unguessable string — never matches any real password, used only
// to give bcrypt.compare something genuine to hash against when no user was found.
const DUMMY_HASH = "$2a$12$CwTycUXWue0Thq9StjUM0uJ8qQsYQ8qX8cKUO3/lmZJBHhz6ovh8K";

export async function POST(req: NextRequest) {
  if (!rateLimit(req, "login", 15, 5 * 60_000)) {
    return NextResponse.json({ error: "Too many login attempts. Try again in a few minutes." }, { status: 429 });
  }

  const body = schema.safeParse(await req.json());
  if (!body.success) {
    return NextResponse.json({ error: body.error.flatten() }, { status: 400 });
  }
  const user = await db.user.findUnique({ where: { email: body.data.email } });
  // Always run a bcrypt compare, even for an unknown email, so response time doesn't
  // reveal which addresses are registered (a real user takes ~the same time either way).
  const passwordOk = await verifyPassword(body.data.password, user?.passwordHash ?? DUMMY_HASH);
  if (!user || !passwordOk) {
    return NextResponse.json({ error: "Invalid email or password" }, { status: 401 });
  }
  await setSessionCookie(user.id);
  return NextResponse.json({ userId: user.id });
}
