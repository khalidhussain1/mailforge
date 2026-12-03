import { NextRequest, NextResponse } from "next/server";
import { parse } from "csv-parse/sync";
import { randomUUID } from "crypto";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";

const fieldSchema = z.enum(["email", "firstName", "lastName", "phone", "attribute", "ignore"]);
const schema = z.object({
  csv: z.string().min(1),
  mapping: z.record(z.string(), fieldSchema).optional(),
  skipConfirmation: z.boolean().optional(),
  dryRun: z.boolean().optional(),
});

/**
 * Bulk-imports contacts from CSV text, using the column mapping chosen in the import
 * wizard's preview step (falls back to matching columns literally by name if no mapping
 * is given, for any direct API caller). By default rows are marked UNCONFIRMED and the
 * worker gradually sends confirmation emails (see scripts/worker.ts). When
 * `skipConfirmation` is set, rows are marked SUBSCRIBED immediately instead — intended
 * for an existing customer list that has already agreed to be contacted, not for a
 * purchased/scraped/cold list. `dryRun` computes the same validation/dedup stats without
 * writing anything, so the wizard can show a real preview before the user confirms.
 */
export async function POST(req: NextRequest) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = schema.safeParse(await req.json());
  if (!body.success) return NextResponse.json({ error: body.error.flatten() }, { status: 400 });

  let rows: Record<string, string>[];
  try {
    rows = parse(body.data.csv, { columns: true, skip_empty_lines: true, trim: true });
  } catch (err) {
    return NextResponse.json({ error: `Could not parse CSV: ${(err as Error).message}` }, { status: 400 });
  }

  const headers = rows.length > 0 ? Object.keys(rows[0]) : [];
  const KNOWN_COLUMNS = new Set(["email", "firstName", "lastName", "phone"]);
  const mapping: Record<string, string> =
    body.data.mapping ??
    Object.fromEntries(headers.map((h) => [h, KNOWN_COLUMNS.has(h) ? h : "attribute"]));

  const existingEmails = new Set(
    (await db.contact.findMany({ where: { workspaceId: workspace.id }, select: { email: true } })).map(
      (c) => c.email,
    ),
  );

  const skipConfirmation = body.data.skipConfirmation ?? false;

  let imported = 0;
  let invalidEmail = 0;
  let duplicateExisting = 0;
  let duplicateInFile = 0;
  const seenInFile = new Set<string>();
  const toCreate: {
    workspaceId: string;
    email: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    attributes: Record<string, string>;
    status: "UNCONFIRMED" | "SUBSCRIBED";
    confirmToken: string | null;
    source: string;
  }[] = [];

  for (const row of rows) {
    let email = "";
    let firstName: string | undefined;
    let lastName: string | undefined;
    let phone: string | undefined;
    const attributes: Record<string, string> = {};

    for (const [header, value] of Object.entries(row)) {
      const field = mapping[header] ?? (header === "email" ? "email" : "attribute");
      if (!value) continue;
      if (field === "email") email = value.trim().toLowerCase();
      else if (field === "firstName") firstName = value;
      else if (field === "lastName") lastName = value;
      else if (field === "phone") phone = value;
      else if (field === "attribute") attributes[header] = value;
    }

    if (!email || !email.includes("@")) {
      invalidEmail++;
      continue;
    }
    if (existingEmails.has(email)) {
      duplicateExisting++;
      continue;
    }

    if (seenInFile.has(email)) {
      duplicateInFile++;
      continue;
    }
    seenInFile.add(email);

    toCreate.push({
      workspaceId: workspace.id,
      email,
      firstName,
      lastName,
      phone,
      attributes,
      status: skipConfirmation ? "SUBSCRIBED" : "UNCONFIRMED",
      confirmToken: skipConfirmation ? null : randomUUID(),
      source: "csv_import",
    });
    imported++;
  }

  if (toCreate.length > 0 && !body.data.dryRun) {
    await db.contact.createMany({ data: toCreate });
  }

  return NextResponse.json({
    imported: body.data.dryRun ? 0 : imported,
    wouldImport: imported,
    invalidEmail,
    duplicateExisting,
    duplicateInFile,
    skipped: invalidEmail + duplicateExisting + duplicateInFile,
    total: rows.length,
  });
}
