import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { triggerContactCreated, triggerSegmentEntry } from "@/lib/automation/engine";

export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const contact = await db.contact.findUnique({ where: { confirmToken: token } });
  if (!contact) {
    return NextResponse.json({ error: "Invalid or expired confirmation link" }, { status: 404 });
  }

  await db.contact.update({
    where: { id: contact.id },
    data: { status: "SUBSCRIBED", confirmToken: null },
  });
  await db.event.create({
    data: { workspaceId: contact.workspaceId, contactId: contact.id, type: "SUBSCRIBED" },
  });

  await triggerContactCreated(contact.workspaceId, contact.id);
  await triggerSegmentEntry(contact.workspaceId, contact.id);

  return NextResponse.json({ ok: true, message: "Subscription confirmed" });
}
