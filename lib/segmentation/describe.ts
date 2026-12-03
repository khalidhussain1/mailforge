import type { SegmentCondition, SegmentRules } from "./engine";

const OP_LABELS: Record<string, string> = {
  eq: "is",
  neq: "is not",
  gt: "is greater than",
  gte: "is at least",
  lt: "is less than",
  lte: "is at most",
  contains: "contains",
  exists: "is set",
};

const FIELD_LABELS: Record<string, string> = {
  status: "Status",
  email: "Email",
  firstName: "First name",
  lastName: "Last name",
  phone: "Phone",
};

function describeCondition(cond: SegmentCondition): string {
  if (cond.kind === "tag") return `Tagged "${cond.tagName}"`;
  if (cond.kind === "attribute") {
    const field = FIELD_LABELS[cond.field] ?? (cond.field.startsWith("attributes.") ? cond.field.slice(11) : cond.field);
    const opLabel = OP_LABELS[cond.op] ?? cond.op;
    if (cond.op === "exists") return `${field} ${opLabel}`;
    return `${field} ${opLabel} ${JSON.stringify(cond.value)}`;
  }
  const opLabel = OP_LABELS[cond.op] ?? cond.op;
  const window = cond.withinDays ? ` in the last ${cond.withinDays} days` : "";
  return `${cond.eventType.replace(/_/g, " ").toLowerCase()} count ${opLabel} ${cond.value}${window}`;
}

/** Renders segment rules as plain-English lines, for display in place of raw JSON. */
export function describeRules(rules: SegmentRules): { matchLabel: string; lines: string[] } {
  return {
    matchLabel: rules.match === "all" ? "Match ALL of:" : "Match ANY of:",
    lines: rules.conditions.length > 0 ? rules.conditions.map(describeCondition) : ["No conditions — matches everyone"],
  };
}
