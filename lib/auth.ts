import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { db } from "@/lib/db";

const JWT_SECRET = process.env.JWT_SECRET;
const COOKIE_NAME = "mf_session";

function requireSecret(): string {
  if (!JWT_SECRET) {
    throw new Error("JWT_SECRET env var is not set");
  }
  return JWT_SECRET;
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export function signSession(userId: string): string {
  return jwt.sign({ sub: userId }, requireSecret(), { expiresIn: "30d" });
}

export async function setSessionCookie(userId: string) {
  const token = signSession(userId);
  const store = await cookies();
  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearSessionCookie() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function getCurrentUser() {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, requireSecret()) as { sub: string };
    return db.user.findUnique({ where: { id: payload.sub } });
  } catch {
    return null;
  }
}

/** First workspace owned by the current user; MVP assumes one workspace per user. */
export async function getCurrentWorkspace() {
  const user = await getCurrentUser();
  if (!user) return null;
  const membership = await db.workspaceMember.findFirst({
    where: { userId: user.id },
    include: { workspace: true },
  });
  return membership?.workspace ?? null;
}
