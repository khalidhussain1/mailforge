import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { sendConfirmationEmail } from "@/lib/email/confirm";
import { rateLimit } from "@/lib/security/rateLimit";

const schema = z.object({
  workspaceId: z.string().min(1),
  email: z.string().email(),
  firstName: z.string().max(100).optional(),
});

/**
 * Public, unauthenticated signup endpoint for the embeddable form (see /f/[workspaceId]).
 * Always goes through double opt-in regardless of what the workspace's own skipConfirmation
 * toggle allows elsewhere — a public web form is exactly the "unknown source" case that
 * compliance model exists for, unlike an operator importing their own known customer list.
 */
export async function POST(req: NextRequest) {
  if (!rateLimit(req, "public-subscribe", 5, 10 * 60_000)) {
    return NextResponse.json({ error: "Too many signups from this network. Please try again later." }, { status: 429 });
  }

  const body = schema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: "Please enter a valid email address." }, { status: 400 });

  const workspace = await db.workspace.findUnique({ where: { id: body.data.workspaceId } });
  if (!workspace) return NextResponse.json({ error: "This signup form is not available." }, { status: 404 });

  const email = body.data.email.toLowerCase();
  const existing = await db.contact.findUnique({
    where: { workspaceId_email: { workspaceId: workspace.id, email } },
  });

  if (existing) {
    if (existing.status === "UNCONFIRMED") {
      return NextResponse.json({ ok: true, message: "You're already signed up — check your inbox to confirm." });
    }
    return NextResponse.json({ ok: true, message: "You're already subscribed." });
  }

  const contact = await db.contact.create({
    data: {
      workspaceId: workspace.id,
      email,
      firstName: body.data.firstName || undefined,
      status: "UNCONFIRMED",
      confirmToken: randomUUID(),
      source: "public_form",
    },
  });
  await sendConfirmationEmail(contact);

  return NextResponse.json({ ok: true, message: "Almost done — check your inbox to confirm your subscription." });
}
