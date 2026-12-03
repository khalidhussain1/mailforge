import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { randomUUID } from "crypto";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";
import { sendConfirmationEmail } from "@/lib/email/confirm";
import { triggerContactCreated, triggerSegmentEntry } from "@/lib/automation/engine";

const createSchema = z.object({
  email: z.string().email(),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  phone: z.string().optional(),
  attributes: z.record(z.string(), z.unknown()).optional(),
  source: z.string().optional(),
  /** For an existing/already-opted-in customer list — skips the confirmation email. */
  skipConfirmation: z.boolean().optional(),
});

export async function GET(req: NextRequest) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Number(searchParams.get("page") ?? "1"));
  const pageSize = 50;

  const [contacts, total] = await Promise.all([
    db.contact.findMany({
      where: { workspaceId: workspace.id },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: { tags: { include: { tag: true } } },
    }),
    db.contact.count({ where: { workspaceId: workspace.id } }),
  ]);

  return NextResponse.json({ contacts, total, page, pageSize });
}

export async function POST(req: NextRequest) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = createSchema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  const existing = await db.contact.findUnique({
    where: { workspaceId_email: { workspaceId: workspace.id, email: body.data.email } },
  });
  if (existing) return NextResponse.json({ error: "Contact already exists" }, { status: 409 });

  const { skipConfirmation, ...fields } = body.data;
  const contact = await db.contact.create({
    data: {
      ...fields,
      attributes: fields.attributes as Prisma.InputJsonValue | undefined,
      workspaceId: workspace.id,
      status: skipConfirmation ? "SUBSCRIBED" : "UNCONFIRMED",
      confirmToken: skipConfirmation ? null : randomUUID(),
    },
  });

  if (skipConfirmation) {
    await db.event.create({
      data: { workspaceId: workspace.id, contactId: contact.id, type: "SUBSCRIBED" },
    });
    await triggerContactCreated(workspace.id, contact.id);
    await triggerSegmentEntry(workspace.id, contact.id);
  } else {
    // Double opt-in: require explicit confirmation before this contact can be mailed in bulk.
    await sendConfirmationEmail(contact);
  }

  return NextResponse.json({ contact }, { status: 201 });
}
