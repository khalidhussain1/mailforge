import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { db } from "@/lib/db";
import { toCsv } from "@/lib/reports/csv";

export async function GET() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const contacts = await db.contact.findMany({
    where: { workspaceId: workspace.id },
    orderBy: { createdAt: "desc" },
    include: { tags: { include: { tag: true } } },
  });

  const csv = toCsv(
    ["email", "firstName", "lastName", "phone", "status", "source", "tags", "createdAt"],
    contacts.map((c) => [
      c.email,
      c.firstName ?? "",
      c.lastName ?? "",
      c.phone ?? "",
      c.status,
      c.source ?? "",
      c.tags.map((t) => t.tag.name).join("; "),
      c.createdAt.toISOString(),
    ]),
  );

  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="contacts-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
