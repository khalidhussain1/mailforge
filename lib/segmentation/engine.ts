import { db } from "@/lib/db";
import type { Contact, ContactStatus, EventType } from "@prisma/client";

type Op = "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "contains" | "exists";

interface AttributeCondition {
  kind: "attribute";
  /** Dot path, e.g. "attributes.plan" or "firstName" or "status" */
  field: string;
  op: Op;
  value?: unknown;
}

interface EventCountCondition {
  kind: "event_count";
  eventType: EventType;
  op: Op;
  value: number;
  /** Only count events from the last N days; omit for all-time. */
  withinDays?: number;
}

interface TagCondition {
  kind: "tag";
  tagName: string;
}

export type SegmentCondition = AttributeCondition | EventCountCondition | TagCondition;

export interface SegmentRules {
  match: "all" | "any";
  conditions: SegmentCondition[];
}

function getPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((acc, key) => {
    if (acc && typeof acc === "object" && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

function compare(op: Op, actual: unknown, expected: unknown): boolean {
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
    default:
      return false;
  }
}

interface EvalContext {
  contact: Contact;
  tagNames: Set<string>;
  eventCounts: Map<EventType, number[]>; // type -> list of timestamps (ms)
}

function evalCondition(cond: SegmentCondition, ctx: EvalContext): boolean {
  if (cond.kind === "attribute") {
    const actual = cond.field === "status" ? ctx.contact.status : getPath(ctx.contact, cond.field);
    return compare(cond.op, actual, cond.value);
  }
  if (cond.kind === "tag") {
    return ctx.tagNames.has(cond.tagName);
  }
  if (cond.kind === "event_count") {
    const timestamps = ctx.eventCounts.get(cond.eventType) ?? [];
    const cutoff = cond.withinDays ? Date.now() - cond.withinDays * 86_400_000 : -Infinity;
    const count = timestamps.filter((t) => t >= cutoff).length;
    return compare(cond.op, count, cond.value);
  }
  return false;
}

function evalRules(rules: SegmentRules, ctx: EvalContext): boolean {
  if (rules.conditions.length === 0) return true;
  return rules.match === "all"
    ? rules.conditions.every((c) => evalCondition(c, ctx))
    : rules.conditions.some((c) => evalCondition(c, ctx));
}

/** Evaluates a single contact against segment rules. Useful for automation triggers. */
export async function contactMatchesSegment(contactId: string, rules: SegmentRules): Promise<boolean> {
  const contact = await db.contact.findUniqueOrThrow({
    where: { id: contactId },
    include: { tags: { include: { tag: true } } },
  });
  const needsEvents = rules.conditions.some((c) => c.kind === "event_count");
  const events = needsEvents
    ? await db.event.findMany({ where: { contactId }, select: { type: true, createdAt: true } })
    : [];
  const eventCounts = new Map<EventType, number[]>();
  for (const e of events) {
    const arr = eventCounts.get(e.type) ?? [];
    arr.push(e.createdAt.getTime());
    eventCounts.set(e.type, arr);
  }
  return evalRules(rules, {
    contact,
    tagNames: new Set(contact.tags.map((t) => t.tag.name)),
    eventCounts,
  });
}

/** Resolves every contact in a workspace that currently matches the segment's rules. */
export async function resolveSegmentContacts(workspaceId: string, rules: SegmentRules): Promise<Contact[]> {
  const contacts = await db.contact.findMany({
    where: { workspaceId, status: { not: "UNSUBSCRIBED" as ContactStatus } },
    include: { tags: { include: { tag: true } } },
  });

  const needsEvents = rules.conditions.some((c) => c.kind === "event_count");
  const eventsByContact = new Map<string, { type: EventType; createdAt: Date }[]>();
  if (needsEvents) {
    const events = await db.event.findMany({
      where: { workspaceId },
      select: { contactId: true, type: true, createdAt: true },
    });
    for (const e of events) {
      const arr = eventsByContact.get(e.contactId) ?? [];
      arr.push(e);
      eventsByContact.set(e.contactId, arr);
    }
  }

  return contacts.filter((contact) => {
    const eventCounts = new Map<EventType, number[]>();
    for (const e of eventsByContact.get(contact.id) ?? []) {
      const arr = eventCounts.get(e.type) ?? [];
      arr.push(e.createdAt.getTime());
      eventCounts.set(e.type, arr);
    }
    return evalRules(rules, {
      contact,
      tagNames: new Set(contact.tags.map((t) => t.tag.name)),
      eventCounts,
    });
  });
}
