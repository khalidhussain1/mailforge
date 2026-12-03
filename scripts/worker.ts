/**
 * Background worker: run alongside the web app with `npm run worker`, for local/
 * always-on deployments. On serverless (Vercel), use app/api/cron/tick instead,
 * triggered on a schedule by GitHub Actions or Vercel Cron — see lib/worker/tick.ts
 * for the shared logic both paths run.
 */
import "dotenv/config";
import { runWorkerTick } from "@/lib/worker/tick";

const TICK_MS = Number(process.env.WORKER_TICK_MS ?? 15_000);

async function tick(): Promise<void> {
  try {
    await runWorkerTick();
  } catch {
    // Already logged inside runWorkerTick(); keep the loop alive either way.
  }
}

console.log(`[worker] Starting, polling every ${TICK_MS}ms`);
void tick();
setInterval(tick, TICK_MS);
