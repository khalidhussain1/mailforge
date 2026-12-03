import { NextRequest, NextResponse } from "next/server";
import { recordClick } from "@/lib/email/tracking";

export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const to = new URL(req.url).searchParams.get("to");

  let destination: URL;
  try {
    destination = new URL(to ?? "");
    if (destination.protocol !== "http:" && destination.protocol !== "https:") throw new Error("bad protocol");
  } catch {
    return NextResponse.json({ error: "Invalid redirect target" }, { status: 400 });
  }

  await recordClick(token);
  return NextResponse.redirect(destination, { status: 302 });
}
