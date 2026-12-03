import { NextRequest, NextResponse } from "next/server";
import { runWorkerTick } from "@/lib/worker/tick";

export const maxDuration = 60;

/**
 * Serverless equivalent of scripts/worker.ts's loop — one tick per invocation, meant to
 * be called on a schedule (GitHub Actions cron hitting this on the deployed URL, since
 * Vercel's free plan only allows once-daily cron jobs, far too infrequent for sending
 * confirmation emails or gradually-rated campaigns). Requires a shared secret so this
 * can't be used by a stranger to trigger arbitrary sends.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "CRON_SECRET is not configured on the server" }, { status: 500 });
  }
  const provided = req.headers.get("x-cron-secret") ?? new URL(req.url).searchParams.get("secret");
  if (provided !== secret) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await runWorkerTick();
    return NextResponse.json({ ok: true });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  return POST(req);
}
