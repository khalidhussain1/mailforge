"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, ArrowUp, ArrowDown, Mail, Clock, Tag, TagIcon, Webhook, Code, GitBranch } from "lucide-react";
import { flattenSteps, type BuilderStep, type SimpleStepKind, type SimpleStepState, type ConditionStepState } from "@/lib/automationBuilder/flatten";

interface Option {
  id: string;
  name: string;
}

const SIMPLE_STEP_META: Record<SimpleStepKind, { label: string; icon: React.ComponentType<{ size?: number }> }> = {
  SEND_EMAIL: { label: "Send email", icon: Mail },
  WAIT: { label: "Wait", icon: Clock },
  ADD_TAG: { label: "Add tag", icon: Tag },
  REMOVE_TAG: { label: "Remove tag", icon: TagIcon },
  WEBHOOK: { label: "Call webhook", icon: Webhook },
};

const CONDITION_FIELDS = [
  { value: "status", label: "Status" },
  { value: "firstName", label: "First name" },
  { value: "lastName", label: "Last name" },
  { value: "phone", label: "Phone" },
];
const STATUS_VALUES = ["SUBSCRIBED", "UNCONFIRMED", "UNSUBSCRIBED", "BOUNCED", "COMPLAINED"];
const CONDITION_OPS = [
  { value: "eq", label: "is" },
  { value: "neq", label: "is not" },
  { value: "contains", label: "contains" },
  { value: "exists", label: "is set" },
];

let stepCounter = 0;
function newId() {
  stepCounter += 1;
  return `step-${stepCounter}`;
}

function newSimpleStep(kind: SimpleStepKind): SimpleStepState {
  return { id: newId(), kind, templateId: "", hours: "24", tagName: "", url: "" };
}
function newConditionStep(): ConditionStepState {
  return { id: newId(), kind: "CONDITION", field: "status", op: "eq", value: "SUBSCRIBED", trueSteps: [], falseSteps: [] };
}

function SimpleStepRow({
  step,
  templates,
  onChange,
  onRemove,
  onMoveUp,
  onMoveDown,
  canMoveUp,
  canMoveDown,
}: {
  step: SimpleStepState;
  templates: Option[];
  onChange: (patch: Partial<SimpleStepState>) => void;
  onRemove: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
}) {
  const Icon = SIMPLE_STEP_META[step.kind].icon;
  return (
    <div className="flex items-start gap-2 rounded-md p-2.5" style={{ background: "var(--color-canvas)" }}>
      <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full" style={{ background: "var(--color-accent)", color: "white" }}>
        <Icon size={13} />
      </div>
      <div className="flex flex-1 flex-wrap items-center gap-1.5">
        <select
          value={step.kind}
          onChange={(e) => onChange({ kind: e.target.value as SimpleStepKind })}
          className="mf-input" style={{ width: "auto", padding: "4px 8px", fontSize: "0.8rem" }}
        >
          {Object.entries(SIMPLE_STEP_META).map(([k, m]) => <option key={k} value={k}>{m.label}</option>)}
        </select>

        {step.kind === "SEND_EMAIL" && (
          <select value={step.templateId} onChange={(e) => onChange({ templateId: e.target.value })} className="mf-input" style={{ width: "auto", padding: "4px 8px", fontSize: "0.8rem" }}>
            <option value="">Select template...</option>
            {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        )}
        {step.kind === "WAIT" && (
          <>
            <input value={step.hours} onChange={(e) => onChange({ hours: e.target.value })} type="number" min="1" className="mf-input" style={{ width: 70, padding: "4px 8px", fontSize: "0.8rem" }} />
            <span className="text-xs" style={{ color: "var(--color-ink-muted)" }}>hours</span>
          </>
        )}
        {(step.kind === "ADD_TAG" || step.kind === "REMOVE_TAG") && (
          <input value={step.tagName} onChange={(e) => onChange({ tagName: e.target.value })} placeholder="tag name" className="mf-input" style={{ width: 140, padding: "4px 8px", fontSize: "0.8rem" }} />
        )}
        {step.kind === "WEBHOOK" && (
          <input value={step.url} onChange={(e) => onChange({ url: e.target.value })} placeholder="https://..." className="mf-input" style={{ width: 220, padding: "4px 8px", fontSize: "0.8rem" }} />
        )}
      </div>
      <div className="flex shrink-0 items-center gap-0.5">
        {onMoveUp && <button type="button" onClick={onMoveUp} disabled={!canMoveUp} style={{ color: "var(--color-ink-faint)" }} aria-label="Move up"><ArrowUp size={13} /></button>}
        {onMoveDown && <button type="button" onClick={onMoveDown} disabled={!canMoveDown} style={{ color: "var(--color-ink-faint)" }} aria-label="Move down"><ArrowDown size={13} /></button>}
        <button type="button" onClick={onRemove} style={{ color: "var(--color-ink-faint)" }} aria-label="Remove step"><Trash2 size={13} /></button>
      </div>
    </div>
  );
}

function BranchList({
  label,
  steps,
  templates,
  onChange,
}: {
  label: string;
  steps: SimpleStepState[];
  templates: Option[];
  onChange: (steps: SimpleStepState[]) => void;
}) {
  function update(id: string, patch: Partial<SimpleStepState>) {
    onChange(steps.map((s) => (s.id === id ? { ...s, ...patch } : s)));
  }
  function remove(id: string) {
    onChange(steps.filter((s) => s.id !== id));
  }
  function move(id: string, dir: -1 | 1) {
    const i = steps.findIndex((s) => s.id === id);
    const j = i + dir;
    if (j < 0 || j >= steps.length) return;
    const copy = [...steps];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    onChange(copy);
  }
  return (
    <div className="flex flex-col gap-1.5 rounded-md border p-2" style={{ borderColor: "var(--color-border)" }}>
      <div className="text-xs font-medium" style={{ color: "var(--color-ink-muted)" }}>{label}</div>
      {steps.map((s, i) => (
        <SimpleStepRow
          key={s.id}
          step={s}
          templates={templates}
          onChange={(patch) => update(s.id, patch)}
          onRemove={() => remove(s.id)}
          onMoveUp={() => move(s.id, -1)}
          onMoveDown={() => move(s.id, 1)}
          canMoveUp={i > 0}
          canMoveDown={i < steps.length - 1}
        />
      ))}
      {steps.length === 0 && <p className="text-xs" style={{ color: "var(--color-ink-faint)" }}>No steps — falls through to whatever comes after this condition.</p>}
      <div className="flex flex-wrap gap-1.5">
        {(Object.keys(SIMPLE_STEP_META) as SimpleStepKind[]).map((kind) => (
          <button key={kind} type="button" onClick={() => onChange([...steps, newSimpleStep(kind)])} className="mf-btn mf-btn-secondary" style={{ fontSize: "0.7rem", padding: "3px 8px" }}>
            <Plus size={11} /> {SIMPLE_STEP_META[kind].label}
          </button>
        ))}
      </div>
    </div>
  );
}

export function CreateAutomationForm({ segments, templates }: { segments: Option[]; templates: Option[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [trigger, setTrigger] = useState("CONTACT_CREATED");
  const [segmentId, setSegmentId] = useState("");
  const [tagName, setTagName] = useState("");
  const [eventType, setEventType] = useState("PURCHASE");
  const [steps, setSteps] = useState<BuilderStep[]>([newSimpleStep("SEND_EMAIL")]);
  const [advancedJson, setAdvancedJson] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  function updateStep(id: string, patch: Partial<BuilderStep>) {
    setSteps((ss) => ss.map((s) => (s.id === id ? ({ ...s, ...patch } as BuilderStep) : s)));
  }
  function removeStep(id: string) {
    setSteps((ss) => ss.filter((s) => s.id !== id));
  }
  function moveStep(id: string, dir: -1 | 1) {
    setSteps((ss) => {
      const i = ss.findIndex((s) => s.id === id);
      const j = i + dir;
      if (i < 0 || j < 0 || j >= ss.length) return ss;
      const copy = [...ss];
      [copy[i], copy[j]] = [copy[j], copy[i]];
      return copy;
    });
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const triggerConfig =
      trigger === "SEGMENT_ENTRY" ? {} : trigger === "TAG_ADDED" ? { tagName } : trigger === "CUSTOM_EVENT" ? { eventType } : {};

    let parsedSteps: unknown;
    if (advancedJson !== null) {
      try {
        parsedSteps = JSON.parse(advancedJson);
      } catch {
        setError("Steps must be valid JSON");
        return;
      }
    } else {
      if (steps.length === 0) {
        setError("Add at least one step");
        return;
      }
      parsedSteps = flattenSteps(steps);
    }

    setLoading(true);
    const res = await fetch("/api/automations", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        name,
        trigger,
        triggerConfig,
        segmentId: trigger === "SEGMENT_ENTRY" ? segmentId : undefined,
        steps: parsedSteps,
      }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(JSON.stringify(data.error));
      return;
    }
    setName("");
    setSteps([newSimpleStep("SEND_EMAIL")]);
    setAdvancedJson(null);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <input name="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Automation name, e.g. Welcome funnel" required className="mf-input" />

      <label className="text-xs" style={{ color: "var(--color-ink-muted)" }}>
        Trigger
        <select value={trigger} onChange={(e) => setTrigger(e.target.value)} className="mf-input ml-2">
          <option value="CONTACT_CREATED">Contact confirmed/created</option>
          <option value="SEGMENT_ENTRY">Enters a segment</option>
          <option value="TAG_ADDED">Tag added</option>
          <option value="CUSTOM_EVENT">Custom event (from /api/events)</option>
        </select>
      </label>

      {trigger === "SEGMENT_ENTRY" && (
        <select value={segmentId} onChange={(e) => setSegmentId(e.target.value)} required className="mf-input">
          <option value="">Select segment...</option>
          {segments.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      )}
      {trigger === "TAG_ADDED" && (
        <input value={tagName} onChange={(e) => setTagName(e.target.value)} placeholder="Tag name" required className="mf-input" />
      )}
      {trigger === "CUSTOM_EVENT" && (
        <select value={eventType} onChange={(e) => setEventType(e.target.value)} className="mf-input">
          <option value="PURCHASE">PURCHASE</option>
          <option value="PAGE_VISIT">PAGE_VISIT</option>
          <option value="CUSTOM">CUSTOM</option>
        </select>
      )}

      {advancedJson === null ? (
        <>
          <div className="flex flex-col gap-2">
            {steps.map((step, i) => {
              if (step.kind === "CONDITION") {
                return (
                  <div key={step.id} className="flex flex-col gap-2 rounded-md p-2.5" style={{ background: "var(--color-canvas)" }}>
                    <div className="flex items-center gap-1.5">
                      <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full" style={{ background: "var(--color-violet)", color: "white" }}>
                        <GitBranch size={13} />
                      </div>
                      <span className="text-xs font-medium" style={{ color: "var(--color-ink)" }}>If</span>
                      <select value={step.field} onChange={(e) => updateStep(step.id, { field: e.target.value } as Partial<ConditionStepState>)} className="mf-input" style={{ width: "auto", padding: "4px 8px", fontSize: "0.8rem" }}>
                        {CONDITION_FIELDS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                      </select>
                      <select value={step.op} onChange={(e) => updateStep(step.id, { op: e.target.value } as Partial<ConditionStepState>)} className="mf-input" style={{ width: "auto", padding: "4px 8px", fontSize: "0.8rem" }}>
                        {CONDITION_OPS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                      </select>
                      {step.op !== "exists" && (
                        step.field === "status" ? (
                          <select value={step.value} onChange={(e) => updateStep(step.id, { value: e.target.value } as Partial<ConditionStepState>)} className="mf-input" style={{ width: "auto", padding: "4px 8px", fontSize: "0.8rem" }}>
                            {STATUS_VALUES.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        ) : (
                          <input value={step.value} onChange={(e) => updateStep(step.id, { value: e.target.value } as Partial<ConditionStepState>)} placeholder="value" className="mf-input" style={{ width: 120, padding: "4px 8px", fontSize: "0.8rem" }} />
                        )
                      )}
                      <button type="button" onClick={() => removeStep(step.id)} className="ml-auto" style={{ color: "var(--color-ink-faint)" }} aria-label="Remove condition"><Trash2 size={13} /></button>
                    </div>
                    <div className="grid grid-cols-1 gap-2 pl-7 md:grid-cols-2">
                      <BranchList label="If true" steps={step.trueSteps} templates={templates} onChange={(ts) => updateStep(step.id, { trueSteps: ts } as Partial<ConditionStepState>)} />
                      <BranchList label="If false" steps={step.falseSteps} templates={templates} onChange={(fs) => updateStep(step.id, { falseSteps: fs } as Partial<ConditionStepState>)} />
                    </div>
                  </div>
                );
              }
              return (
                <SimpleStepRow
                  key={step.id}
                  step={step}
                  templates={templates}
                  onChange={(patch) => updateStep(step.id, patch)}
                  onRemove={() => removeStep(step.id)}
                  onMoveUp={() => moveStep(step.id, -1)}
                  onMoveDown={() => moveStep(step.id, 1)}
                  canMoveUp={i > 0}
                  canMoveDown={i < steps.length - 1}
                />
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(Object.keys(SIMPLE_STEP_META) as SimpleStepKind[]).map((kind) => (
              <button key={kind} type="button" onClick={() => setSteps((ss) => [...ss, newSimpleStep(kind)])} className="mf-btn mf-btn-secondary" style={{ fontSize: "0.75rem", padding: "4px 10px" }}>
                <Plus size={12} /> {SIMPLE_STEP_META[kind].label}
              </button>
            ))}
            <button type="button" onClick={() => setSteps((ss) => [...ss, newConditionStep()])} className="mf-btn mf-btn-secondary" style={{ fontSize: "0.75rem", padding: "4px 10px" }}>
              <GitBranch size={12} /> Condition
            </button>
            <button
              type="button"
              onClick={() => setAdvancedJson(JSON.stringify(flattenSteps(steps), null, 2))}
              className="ml-auto text-xs underline"
              style={{ color: "var(--color-ink-faint)" }}
            >
              <Code size={12} className="mr-1 inline" /> Edit as JSON
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="text-xs" style={{ color: "var(--color-ink-muted)" }}>
            Available template IDs: {templates.map((t) => `${t.name}=${t.id}`).join(", ") || "none yet"}
          </div>
          <textarea value={advancedJson} onChange={(e) => setAdvancedJson(e.target.value)} rows={10} className="mf-input w-full font-mono text-xs" />
          <button type="button" onClick={() => setAdvancedJson(null)} className="self-start text-xs underline" style={{ color: "var(--color-ink-faint)" }}>
            Back to visual builder
          </button>
        </>
      )}

      <button disabled={loading} className="mf-btn mf-btn-primary self-start">
        <Plus size={14} /> {loading ? "Saving..." : "Create automation"}
      </button>
      {error && <p className="text-sm" style={{ color: "var(--color-error)" }}>{error}</p>}
    </form>
  );
}
