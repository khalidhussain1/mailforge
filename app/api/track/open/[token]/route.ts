import { NextRequest, NextResponse } from "next/server";
import { recordOpen } from "@/lib/email/tracking";

// 1x1 transparent GIF, served after recording the open event.
const PIXEL = Buffer.from("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBTAA7", "base64");

export async function GET(_req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  await recordOpen(token);
  return new NextResponse(PIXEL, { headers: { "content-type": "image/gif", "cache-control": "no-store" } });
}
