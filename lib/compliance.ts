import { db } from "@/lib/db";

/** Returns true if this address must NOT receive mail (unsubscribed/bounced/complained). */
export async function isSuppressed(workspaceId: string, email: string): Promise<boolean> {
  const row = await db.suppression.findUnique({
    where: { workspaceId_email: { workspaceId, email: email.toLowerCase() } },
  });
  return row !== null;
}

/**
 * Loads every suppressed address for a workspace in one query, for callers that need to
 * check many contacts at once (audience estimates, campaign queueing) — avoids an N+1
 * query per contact, which gets slow fast once a list reaches real (thousands+) scale.
 */
export async function getSuppressedEmailSet(workspaceId: string): Promise<Set<string>> {
  const rows = await db.suppression.findMany({ where: { workspaceId }, select: { email: true } });
  return new Set(rows.map((r) => r.email));
}

export async function suppress(
  workspaceId: string,
  email: string,
  reason: "UNSUBSCRIBED" | "BOUNCED" | "COMPLAINED" | "MANUAL",
) {
  await db.suppression.upsert({
    where: { workspaceId_email: { workspaceId, email: email.toLowerCase() } },
    create: { workspaceId, email: email.toLowerCase(), reason },
    update: { reason },
  });
}

export function baseUrl(): string {
  return process.env.APP_URL ?? "http://localhost:3000";
}

export function unsubscribeUrl(trackingToken: string): string {
  return `${baseUrl()}/api/unsubscribe/${trackingToken}`;
}

export function listUnsubscribeHeader(trackingToken: string, supportEmail: string): string {
  return `<mailto:${supportEmail}>, <${unsubscribeUrl(trackingToken)}>`;
}

/** Wraps an outbound link so clicks are recorded before redirecting. */
export function clickTrackingUrl(trackingToken: string, destination: string): string {
  return `${baseUrl()}/api/track/click/${trackingToken}?to=${encodeURIComponent(destination)}`;
}

/**
 * Rewrites <a href="..."> links in HTML to go through click tracking, and appends an
 * unsubscribe footer. Deliberately no open-tracking pixel: Gmail and other clients
 * auto-fetch every image as soon as a message is received (for their own privacy/caching
 * reasons), regardless of whether a human ever looks at it — so a pixel reports "opened"
 * within seconds of sending even when nobody has read the email. A real click is never a
 * false positive, so click-through is the only open signal this app reports.
 */
export function instrumentHtml(html: string, trackingToken: string, unsubscribeEmail: string): string {
  const withTrackedLinks = html.replace(
    /href="(https?:\/\/[^"]+)"/g,
    (_match, url: string) => `href="${clickTrackingUrl(trackingToken, url)}"`,
  );
  const footer = `<p style="font-size:12px;color:#888">You're receiving this email because you opted in. <a href="${unsubscribeUrl(
    trackingToken,
  )}">Unsubscribe</a> | Contact: ${unsubscribeEmail}</p>`;
  return `${withTrackedLinks}${footer}`;
}
