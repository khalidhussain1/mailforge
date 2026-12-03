import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { suppress } from "@/lib/compliance";

/**
 * Brevo transactional webhook (configure in Brevo dashboard to POST here with
 * ?workspaceId=<id>&secret=<workspace apiKey> appended — see the exact URL on the
 * Integrations page). Requires the secret because this endpoint is otherwise an open
 * door: anyone who learns a workspaceId could POST fake bounce/complaint/unsubscribe
 * events and get arbitrary addresses suppressed. The secret reuses the workspace's
 * existing apiKey rather than adding a second credential to manage.
 * Handles bounce/complaint events so suppression stays accurate — the single most
 * important factor in deliverability. https://developers.brevo.com/docs/transactional-webhooks
 */
export async function POST(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const workspaceId = searchParams.get("workspaceId");
  const secret = searchParams.get("secret");
  if (!workspaceId || !secret) return NextResponse.json({ error: "Missing workspaceId or secret" }, { status: 400 });

  const workspace = await db.workspace.findUnique({ where: { id: workspaceId }, select: { apiKey: true } });
  if (!workspace || workspace.apiKey !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const payload = await req.json();
  const events = Array.isArray(payload) ? payload : [payload];

  for (const event of events) {
    const email = event.email as string | undefined;
    const type = event.event as string | undefined;
    if (!email || !type) continue;

    if (type === "hard_bounce" || type === "soft_bounce") {
      await suppress(workspaceId, email, "BOUNCED");
      await db.contact.updateMany({ where: { workspaceId, email }, data: { status: "BOUNCED" } });
    } else if (type === "spam") {
      await suppress(workspaceId, email, "COMPLAINED");
      await db.contact.updateMany({ where: { workspaceId, email }, data: { status: "COMPLAINED" } });
    } else if (type === "unsubscribed") {
      await suppress(workspaceId, email, "UNSUBSCRIBED");
      await db.contact.updateMany({ where: { workspaceId, email }, data: { status: "UNSUBSCRIBED" } });
    }
  }

  return NextResponse.json({ ok: true });
}
