import { NextResponse } from "next/server";
import { getCurrentWorkspace } from "@/lib/auth";
import { db } from "@/lib/db";
import { toCsv } from "@/lib/reports/csv";

export async function GET() {
  const workspace = await getCurrentWorkspace();
  if (!workspace) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const campaigns = await db.campaign.findMany({
    where: { workspaceId: workspace.id },
    orderBy: { createdAt: "desc" },
    include: { template: { select: { name: true } }, recipients: { select: { status: true, openedAt: true, clickedAt: true } } },
  });

  const rows = campaigns.map((c) => {
    const attempted = c.recipients.filter((r) => r.status !== "PENDING").length;
    const opened = c.recipients.filter((r) => r.openedAt !== null).length;
    const clicked = c.recipients.filter((r) => r.clickedAt !== null).length;
    const bounced = c.recipients.filter((r) => r.status === "BOUNCED").length;
    const pct = (n: number, d: number) => (d > 0 ? `${((n / d) * 100).toFixed(1)}%` : "-");
    return [
      c.name,
      c.template.name,
      c.status,
      c.sentAt?.toISOString() ?? "",
      c.recipients.length,
      attempted,
      opened,
      clicked,
      bounced,
      pct(opened, attempted),
      pct(clicked, attempted),
    ];
  });

  const csv = toCsv(
    ["name", "template", "status", "sentAt", "recipients", "attempted", "opened", "clicked", "bounced", "openRate", "clickRate"],
    rows,
  );

  return new NextResponse(csv, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="campaigns-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
