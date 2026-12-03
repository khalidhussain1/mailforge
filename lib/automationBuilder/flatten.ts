export type SimpleStepKind = "SEND_EMAIL" | "WAIT" | "ADD_TAG" | "REMOVE_TAG" | "WEBHOOK";

export interface SimpleStepState {
  id: string;
  kind: SimpleStepKind;
  templateId?: string;
  hours?: string;
  tagName?: string;
  url?: string;
}

export interface ConditionStepState {
  id: string;
  kind: "CONDITION";
  field: string;
  op: string;
  value: string;
  trueSteps: SimpleStepState[];
  falseSteps: SimpleStepState[];
}

export type BuilderStep = SimpleStepState | ConditionStepState;

export interface StepPayload {
  order: number;
  type: string;
  config: Record<string, unknown>;
  templateId?: string;
}

function simpleToPayload(s: SimpleStepState, order: number): StepPayload {
  if (s.kind === "SEND_EMAIL") return { order, type: "SEND_EMAIL", config: {}, templateId: s.templateId };
  if (s.kind === "WAIT") return { order, type: "WAIT", config: { hours: Number(s.hours) || 1 } };
  if (s.kind === "ADD_TAG") return { order, type: "ADD_TAG", config: { tagName: s.tagName ?? "" } };
  if (s.kind === "REMOVE_TAG") return { order, type: "REMOVE_TAG", config: { tagName: s.tagName ?? "" } };
  return { order, type: "WEBHOOK", config: { url: s.url ?? "" } };
}

/**
 * Flattens the builder's tree (top-level steps, each optionally a CONDITION with its own
 * true/false branch of simple steps) into the flat, order-indexed array the API and engine
 * expect. A CONDITION's true branch gets an auto-inserted JUMP step after it so it skips
 * over the false branch's steps instead of falling through into them — the engine only
 * knows order+1 for simple steps, so without this the true branch would silently execute
 * the false branch's steps too.
 */
export function flattenSteps(steps: BuilderStep[]): StepPayload[] {
  let order = 0;
  const payloads: StepPayload[] = [];

  for (const step of steps) {
    if (step.kind !== "CONDITION") {
      payloads.push(simpleToPayload(step, order));
      order++;
      continue;
    }

    const conditionOrder = order++;
    const conditionPayloadIndex = payloads.length;
    payloads.push({ order: conditionOrder, type: "CONDITION", config: {} });

    const trueStart = order;
    for (const s of step.trueSteps) {
      payloads.push(simpleToPayload(s, order));
      order++;
    }
    const trueHasSteps = step.trueSteps.length > 0;

    let jumpPayloadIndex = -1;
    let jumpOrder = -1;
    if (trueHasSteps) {
      jumpOrder = order++;
      jumpPayloadIndex = payloads.length;
      payloads.push({ order: jumpOrder, type: "JUMP", config: {} });
    }

    const falseStart = order;
    for (const s of step.falseSteps) {
      payloads.push(simpleToPayload(s, order));
      order++;
    }
    const falseHasSteps = step.falseSteps.length > 0;

    const continueOrder = order;

    payloads[conditionPayloadIndex] = {
      order: conditionOrder,
      type: "CONDITION",
      config: {
        field: step.field,
        op: step.op,
        value: step.op === "exists" ? undefined : step.value,
        onTrueStepOrder: trueHasSteps ? trueStart : continueOrder,
        onFalseStepOrder: falseHasSteps ? falseStart : continueOrder,
      },
    };
    if (jumpPayloadIndex >= 0) {
      payloads[jumpPayloadIndex] = { order: jumpOrder, type: "JUMP", config: { toOrder: continueOrder } };
    }
  }

  return payloads;
}
