import { NextRequest } from "next/server";

interface Bucket {
  count: number;
  resetAt: number;
}

/**
 * In-memory sliding-window rate limiter, per process. No Redis/queue infra for this
 * project, so this only protects a single web process — correct for this deployment
 * (one server, no horizontal scaling) but would need a shared store if that changes.
 * Good enough to stop casual abuse of public endpoints (brute force, spam signups,
 * email-bombing a stranger's inbox via the public subscribe form).
 */
const buckets = new Map<string, Bucket>();

function getClientIp(req: NextRequest): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

/** Returns true if the request should be allowed, false if it's over the limit. */
export function rateLimit(req: NextRequest, routeKey: string, limit: number, windowMs: number): boolean {
  const key = `${routeKey}:${getClientIp(req)}`;
  const now = Date.now();
  const bucket = buckets.get(key);

  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= limit) return false;
  bucket.count++;
  return true;
}

// Periodically clear stale buckets so this map doesn't grow unbounded over a long-running process.
setInterval(() => {
  const now = Date.now();
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}, 10 * 60_000).unref();
