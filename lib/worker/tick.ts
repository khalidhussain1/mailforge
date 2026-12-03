import { db } from "@/lib/db";
import { sendCampaignEmail } from "@/lib/email/send";
import { sendConfirmationEmail } from "@/lib/email/confirm";
import { queueCampaign } from "@/lib/campaigns/queue";
import { resumeDueRuns } from "@/lib/automation/engine";

const CAMPAIGN_BATCH_SIZE = Number(process.env.CAMPAIGN_BATCH_SIZE ?? 20);
const CONFIRMATION_BATCH_SIZE = Number(process.env.CONFIRMATION_BATCH_SIZE ?? 20);

async function promoteScheduledCampaigns(): Promise<void> {
  const due = await db.campaign.findMany({
    where: { status: "SCHEDULED", scheduledAt: { lte: new Date() } },
    select: { id: true },
  });
  for (const campaign of due) {
    const queued = await queueCampaign(campaign.id);
    console.log(`[worker] Promoted scheduled campaign ${campaign.id}: ${queued} recipients queued.`);
  }
}

async function sendPendingCampaignEmails(): Promise<void> {
  const pending = await db.campaignRecipient.findMany({
    where: { status: "PENDING", campaign: { status: "SENDING" } },
    take: CAMPAIGN_BATCH_SIZE,
    select: { id: true, campaignId: true },
  });
  for (const recipient of pending) {
    await sendCampaignEmail(recipient.id);
  }
  if (pending.length > 0) console.log(`[worker] Sent ${pending.length} campaign email(s).`);

  // Close out campaigns with nothing left to send.
  const activeCampaigns = await db.campaign.findMany({ where: { status: "SENDING" } });
  for (const campaign of activeCampaigns) {
    const remaining = await db.campaignRecipient.count({ where: { campaignId: campaign.id, status: "PENDING" } });
    if (remaining === 0) {
      await db.campaign.update({ where: { id: campaign.id }, data: { status: "SENT", sentAt: new Date() } });
      console.log(`[worker] Campaign ${campaign.id} fully sent.`);
    }
  }
}

async function sendPendingConfirmations(): Promise<void> {
  const pending = await db.contact.findMany({
    where: { status: "UNCONFIRMED", confirmationSentAt: null },
    take: CONFIRMATION_BATCH_SIZE,
  });
  for (const contact of pending) {
    try {
      await sendConfirmationEmail(contact);
    } catch (err) {
      console.error(`[worker] Failed to send confirmation to ${contact.email}:`, err);
    }
  }
  if (pending.length > 0) console.log(`[worker] Sent ${pending.length} confirmation email(s).`);
}

/**
 * One full pass of everything the background worker is responsible for. Shared between
 * the long-running local process (scripts/worker.ts, setInterval loop) and the
 * serverless cron route (app/api/cron/tick, invoked on a schedule by GitHub Actions or
 * Vercel Cron) — same logic, just a different thing calling it on a timer.
 */
export async function runWorkerTick(): Promise<void> {
  try {
    await promoteScheduledCampaigns();
    await sendPendingCampaignEmails();
    await sendPendingConfirmations();
    const resumed = await resumeDueRuns();
    if (resumed > 0) console.log(`[worker] Resumed ${resumed} automation run(s).`);
  } catch (err) {
    console.error("[worker] Tick failed:", err);
    throw err;
  }
}
