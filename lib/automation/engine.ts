import { db } from "@/lib/db";
import { sendAutomationEmail } from "@/lib/email/send";
import { contactMatchesSegment } from "@/lib/segmentation/engine";
import type { AutomationRun, Contact } from "@prisma/client";

interface WaitConfig {
  hours: number;
}
interface ConditionConfig {
  field: string; // "attributes.plan" | "status"
  op: "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "contains" | "exists";
  value?: unknown;
  onTrueStepOrder: number;
  onFalseStepOrder: number;
}
interface TagConfig {
  tagName: string;
}
interface WebhookConfig {
  url: string;
}

function getPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

function compare(op: ConditionConfig["op"], actual: unknown, expected: unknown): boolean {
  switch (op) {
    case "eq":
      return actual === expected;
    case "neq":
      return actual !== expected;
    case "gt":
      return Number(actual) > Number(expected);
    case "gte":
      return Number(actual) >= Number(expected);
    case "lt":
      return Number(actual) < Number(expected);
    case "lte":
      return Number(actual) <= Number(expected);
    case "contains":
      return typeof actual === "string" && typeof expected === "string" && actual.includes(expected);
    case "exists":
      return actual !== undefined && actual !== null;
  }
}

/** Enrolls a contact into an automation if not already enrolled, then runs it forward. */
export async function enrollContact(automationId: string, contactId: string): Promise<void> {
  const existing = await db.automationRun.findUnique({
    where: { automationId_contactId: { automationId, contactId } },
  });
  if (existing) return;
  const run = await db.automationRun.create({
    data: { automationId, contactId, currentStepOrder: 0, status: "RUNNING" },
  });
  await advanceRun(run.id);
}

/** Processes steps for a run until it hits a WAIT, completes, or fails. Capped to avoid runaway loops. */
export async function advanceRun(runId: string): Promise<void> {
  for (let i = 0; i < 50; i++) {
    const run = await db.automationRun.findUniqueOrThrow({ where: { id: runId } });
    if (run.status === "COMPLETED" || run.status === "FAILED" || run.status === "WAITING") return;

    const step = await db.automationStep.findUnique({
      where: { automationId_order: { automationId: run.automationId, order: run.currentStepOrder } },
    });
    if (!step) {
      await db.automationRun.update({ where: { id: runId }, data: { status: "COMPLETED", completedAt: new Date() } });
      return;
    }

    const next = await runStep(run, step);
    if (next.wait) {
      await db.automationRun.update({
        where: { id: runId },
        data: { status: "WAITING", resumeAt: next.resumeAt, currentStepOrder: next.nextOrder },
      });
      return;
    }
    if (next.fail) {
      await db.automationRun.update({ where: { id: runId }, data: { status: "FAILED" } });
      return;
    }
    await db.automationRun.update({ where: { id: runId }, data: { currentStepOrder: next.nextOrder } });
  }
  console.error(`Automation run ${runId} hit the 50-step safety cap; pausing as FAILED to avoid a runaway loop.`);
  await db.automationRun.update({ where: { id: runId }, data: { status: "FAILED" } });
}

interface StepOutcome {
  nextOrder: number;
  wait?: boolean;
  resumeAt?: Date;
  fail?: boolean;
}

async function runStep(
  run: AutomationRun,
  step: { id: string; order: number; type: string; config: unknown; templateId: string | null },
): Promise<StepOutcome> {
  const contact = await db.contact.findUniqueOrThrow({ where: { id: run.contactId } });

  switch (step.type) {
    case "SEND_EMAIL": {
      if (!step.templateId) return { nextOrder: step.order + 1, fail: true };
      await sendAutomationEmail(run.id, contact.id, step.templateId);
      return { nextOrder: step.order + 1 };
    }
    case "WAIT": {
      const cfg = step.config as WaitConfig;
      return { nextOrder: step.order + 1, wait: true, resumeAt: new Date(Date.now() + cfg.hours * 3_600_000) };
    }
    case "CONDITION": {
      const cfg = step.config as ConditionConfig;
      const actual = cfg.field === "status" ? contact.status : getPath(contact, cfg.field);
      const matched = compare(cfg.op, actual, cfg.value);
      return { nextOrder: matched ? cfg.onTrueStepOrder : cfg.onFalseStepOrder };
    }
    case "ADD_TAG": {
      const cfg = step.config as TagConfig;
      await addTagToContact(contact, cfg.tagName);
      return { nextOrder: step.order + 1 };
    }
    case "REMOVE_TAG": {
      const cfg = step.config as TagConfig;
      await removeTagFromContact(contact, cfg.tagName);
      return { nextOrder: step.order + 1 };
    }
    case "WEBHOOK": {
      const cfg = step.config as WebhookConfig;
      try {
        await fetch(cfg.url, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ contactId: contact.id, email: contact.email }),
        });
      } catch (err) {
        console.error(`Automation webhook step failed for contact ${contact.id}:`, err);
      }
      return { nextOrder: step.order + 1 };
    }
    case "SMS": {
      // Pluggable stub: wire up a ChannelIntegration of type SMS_TWILIO and swap this
      // for a real Twilio call once that's configured and funded.
      console.log(`[SMS stub] Would message ${contact.phone ?? "(no phone on file)"}:`, step.config);
      return { nextOrder: step.order + 1 };
    }
    case "JUMP": {
      // Unconditional jump — used by the visual builder to make a CONDITION's "true"
      // branch skip over the "false" branch's steps once it finishes, instead of falling
      // through into them via the default order+1 behavior.
      const cfg = step.config as { toOrder: number };
      return { nextOrder: cfg.toOrder };
    }
    default:
      return { nextOrder: step.order + 1 };
  }
}

async function addTagToContact(contact: Contact, tagName: string): Promise<void> {
  const tag = await db.tag.upsert({
    where: { workspaceId_name: { workspaceId: contact.workspaceId, name: tagName } },
    create: { workspaceId: contact.workspaceId, name: tagName },
    update: {},
  });
  await db.contactTag.upsert({
    where: { contactId_tagId: { contactId: contact.id, tagId: tag.id } },
    create: { contactId: contact.id, tagId: tag.id },
    update: {},
  });
  await triggerTagAdded(contact.workspaceId, contact.id, tagName);
}

async function removeTagFromContact(contact: Contact, tagName: string): Promise<void> {
  const tag = await db.tag.findUnique({ where: { workspaceId_name: { workspaceId: contact.workspaceId, name: tagName } } });
  if (!tag) return;
  await db.contactTag.deleteMany({ where: { contactId: contact.id, tagId: tag.id } });
}

// ---- Trigger entry points: call these from API routes when the underlying event happens ----

export async function triggerContactCreated(workspaceId: string, contactId: string): Promise<void> {
  const automations = await db.automation.findMany({ where: { workspaceId, status: "ACTIVE", trigger: "CONTACT_CREATED" } });
  await Promise.all(automations.map((a) => enrollContact(a.id, contactId)));
}

export async function triggerTagAdded(workspaceId: string, contactId: string, tagName: string): Promise<void> {
  const automations = await db.automation.findMany({ where: { workspaceId, status: "ACTIVE", trigger: "TAG_ADDED" } });
  const matching = automations.filter((a) => (a.triggerConfig as { tagName?: string }).tagName === tagName);
  await Promise.all(matching.map((a) => enrollContact(a.id, contactId)));
}

export async function triggerSegmentEntry(workspaceId: string, contactId: string): Promise<void> {
  const automations = await db.automation.findMany({
    where: { workspaceId, status: "ACTIVE", trigger: "SEGMENT_ENTRY" },
    include: { segment: true },
  });
  for (const automation of automations) {
    if (!automation.segment) continue;
    const rules = automation.segment.rules as unknown as Parameters<typeof contactMatchesSegment>[1];
    if (await contactMatchesSegment(contactId, rules)) {
      await enrollContact(automation.id, contactId);
    }
  }
}

export async function triggerCustomEvent(workspaceId: string, contactId: string, eventType: string): Promise<void> {
  const automations = await db.automation.findMany({ where: { workspaceId, status: "ACTIVE", trigger: "CUSTOM_EVENT" } });
  const matching = automations.filter((a) => (a.triggerConfig as { eventType?: string }).eventType === eventType);
  await Promise.all(matching.map((a) => enrollContact(a.id, contactId)));
}

/** Called by the worker loop to resume runs whose WAIT step has elapsed. */
export async function resumeDueRuns(): Promise<number> {
  const due = await db.automationRun.findMany({
    where: { status: "WAITING", resumeAt: { lte: new Date() } },
    select: { id: true },
  });
  for (const run of due) {
    await db.automationRun.update({ where: { id: run.id }, data: { status: "RUNNING" } });
    await advanceRun(run.id);
  }
  return due.length;
}
