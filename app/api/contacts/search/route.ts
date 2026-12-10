import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentWorkspace } from "@/lib/auth";

/** Quick lookup for pickers (e.g. hand-picking campaign recipients): matches email or name. */
export async function GET(req: NextRequest) {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const q = (new URL(req.url).searchParams.get("q") ?? "").trim();
  if (q.length < 2) return NextResponse.json({ contacts: [] });

  const contacts = await db.contact.findMany({
    where: {
      workspaceId: workspace.id,
      OR: [
        { email: { contains: q, mode: "insensitive" } },
        { firstName: { contains: q, mode: "insensitive" } },
        { lastName: { contains: q, mode: "insensitive" } },
      ],
    },
    orderBy: { email: "asc" },
    take: 20,
    select: { id: true, email: true, firstName: true, lastName: true, status: true },
  });

  return NextResponse.json({ contacts });
}
