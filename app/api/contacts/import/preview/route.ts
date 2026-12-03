import { NextRequest, NextResponse } from "next/server";
import { parse } from "csv-parse/sync";
import { z } from "zod";
import { getCurrentWorkspace } from "@/lib/auth";

const schema = z.object({ csv: z.string().min(1) });

type FieldGuess = "email" | "firstName" | "lastName" | "phone" | "attribute" | "ignore";

const ALIASES: Record<string, FieldGuess> = {
  email: "email",
  emailaddress: "email",
  mail: "email",
  firstname: "firstName",
  fname: "firstName",
  first: "firstName",
  givenname: "firstName",
  lastname: "lastName",
  lname: "lastName",
  last: "lastName",
  surname: "lastName",
  phone: "phone",
  phonenumber: "phone",
  mobile: "phone",
  cell: "phone",
  contactnumber: "phone",
};

function guessField(header: string): FieldGuess {
  const normalized = header.toLowerCase().replace(/[^a-z]/g, "");
  if (!normalized) return "ignore";
  return ALIASES[normalized] ?? "attribute";
}

/**
 * Step 1 of the CSV import wizard: parse just enough of the file (headers + a few sample
 * rows) to let the user map columns before anything is written to the database. Nothing
 * is persisted here.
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

  if (rows.length === 0) {
    return NextResponse.json({ error: "That CSV has no data rows." }, { status: 400 });
  }

  const headers = Object.keys(rows[0]);
  const suggestedMapping = Object.fromEntries(headers.map((h) => [h, guessField(h)]));

  return NextResponse.json({
    headers,
    suggestedMapping,
    sampleRows: rows.slice(0, 5),
    totalRows: rows.length,
  });
}
