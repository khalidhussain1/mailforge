import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { suppress } from "@/lib/compliance";
import { contactForToken } from "@/lib/email/tracking";

async function doUnsubscribe(token: string) {
  const resolved = await contactForToken(token);
  if (!resolved) return null;
  await suppress(resolved.workspaceId, resolved.email, "UNSUBSCRIBED");
  await db.contact.update({ where: { id: resolved.contactId }, data: { status: "UNSUBSCRIBED" } });
  await db.event.create({
    data: { workspaceId: resolved.workspaceId, contactId: resolved.contactId, type: "UNSUBSCRIBED" },
  });
  return resolved;
}

export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const result = await doUnsubscribe(token);
  if (!result) return NextResponse.json({ error: "Invalid link" }, { status: 404 });
  return NextResponse.json({ ok: true, message: "You have been unsubscribed." });
}

// RFC 8058 one-click unsubscribe: mailbox providers POST here directly from the List-Unsubscribe header.
export async function POST(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const result = await doUnsubscribe(token);
  if (!result) return NextResponse.json({ error: "Invalid link" }, { status: 404 });
  return NextResponse.json({ ok: true });
}
