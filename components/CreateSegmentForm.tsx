"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2, Users, Code } from "lucide-react";

type Op = "eq" | "neq" | "gt" | "gte" | "lt" | "lte" | "contains" | "exists";

const ATTRIBUTE_FIELDS = [
  { value: "status", label: "Status" },
  { value: "firstName", label: "First name" },
  { value: "lastName", label: "Last name" },
  { value: "phone", label: "Phone" },
  { value: "email", label: "Email" },
  { value: "custom", label: "Custom attribute..." },
];

const STATUS_VALUES = ["SUBSCRIBED", "UNCONFIRMED", "UNSUBSCRIBED", "BOUNCED", "COMPLAINED"];

const EVENT_TYPES = [
  "EMAIL_SENT",
  "EMAIL_OPENED",
  "EMAIL_CLICKED",
  "EMAIL_BOUNCED",
  "EMAIL_COMPLAINED",
  "UNSUBSCRIBED",
  "SUBSCRIBED",
  "PAGE_VISIT",
  "PURCHASE",
  "CUSTOM",
];

const OPS: { value: Op; label: string }[] = [
  { value: "eq", label: "is" },
  { value: "neq", label: "is not" },
  { value: "contains", label: "contains" },
  { value: "gt", label: ">" },
  { value: "gte", label: ">=" },
  { value: "lt", label: "<" },
  { value: "lte", label: "<=" },
  { value: "exists", label: "is set" },
];

interface AttrRow {
  id: string;
  kind: "attribute";
  field: string;
  customField: string;
  op: Op;
  value: string;
}
interface TagRow {
  id: string;
  kind: "tag";
  tagName: string;
}
interface EventRow {
  id: string;
  kind: "event_count";
  eventType: string;
  op: Op;
  value: string;
  withinDays: string;
}
type Row = AttrRow | TagRow | EventRow;

let rowCounter = 0;
function newId() {
  rowCounter += 1;
  return `row-${rowCounter}`;
}

function defaultAttrRow(): AttrRow {
  return { id: newId(), kind: "attribute", field: "status", customField: "", op: "eq", value: "SUBSCRIBED" };
}

function rowToCondition(row: Row): unknown {
  if (row.kind === "tag") return { kind: "tag", tagName: row.tagName };
  if (row.kind === "event_count") {
    return {
      kind: "event_count",
      eventType: row.eventType,
      op: row.op,
      value: Number(row.value) || 0,
      withinDays: row.withinDays ? Number(row.withinDays) : undefined,
    };
  }
  const field = row.field === "custom" ? `attributes.${row.customField}` : row.field;
  return { kind: "attribute", field, op: row.op, value: row.op === "exists" ? undefined : row.value };
}

export function CreateSegmentForm({ tagNames }: { tagNames: string[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [match, setMatch] = useState<"all" | "any">("all");
  const [rows, setRows] = useState<Row[]>([defaultAttrRow()]);
  const [advancedJson, setAdvancedJson] = useState<string | null>(null);
  const [estimate, setEstimate] = useState<{ count: number } | null>(null);
  const [estimating, startEstimating] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const rules = { match, conditions: rows.map(rowToCondition) };

  useEffect(() => {
    if (advancedJson !== null) return;
    startEstimating(async () => {
      const res = await fetch("/api/segments/preview-rules", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(rules),
      });
      if (res.ok) setEstimate(await res.json());
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(rows), match, advancedJson]);

  function updateRow(id: string, patch: Partial<Row>) {
    setRows((rs) => rs.map((r) => (r.id === id ? ({ ...r, ...patch } as Row) : r)));
  }

  function addRow(kind: Row["kind"]) {
    if (kind === "attribute") setRows((rs) => [...rs, defaultAttrRow()]);
    else if (kind === "tag") setRows((rs) => [...rs, { id: newId(), kind: "tag", tagName: tagNames[0] ?? "" }]);
    else setRows((rs) => [...rs, { id: newId(), kind: "event_count", eventType: "EMAIL_OPENED", op: "gte", value: "1", withinDays: "30" }]);
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    let finalRules: unknown = rules;
    if (advancedJson !== null) {
      try {
        finalRules = JSON.parse(advancedJson);
      } catch {
        setLoading(false);
        setError("Rules must be valid JSON");
        return;
      }
    }

    const res = await fetch("/api/segments", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, rules: finalRules }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(JSON.stringify(data.error));
      return;
    }
    setName("");
    setRows([defaultAttrRow()]);
    setMatch("all");
    setAdvancedJson(null);
    setEstimate(null);
    router.refresh();
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Segment name" required className="mf-input" />

      {advancedJson === null ? (
        <>
          <div className="flex items-center gap-2 text-sm" style={{ color: "var(--color-ink-muted)" }}>
            Match
            <select value={match} onChange={(e) => setMatch(e.target.value as "all" | "any")} className="mf-input" style={{ width: "auto", padding: "4px 8px" }}>
              <option value="all">ALL</option>
              <option value="any">ANY</option>
            </select>
            of these conditions:
          </div>

          <div className="flex flex-col gap-2">
            {rows.map((row) => (
              <div key={row.id} className="flex flex-wrap items-center gap-1.5 rounded-md p-2" style={{ background: "var(--color-canvas)" }}>
                {row.kind === "attribute" && (
                  <>
                    <select
                      value={row.field}
                      onChange={(e) => updateRow(row.id, { field: e.target.value } as Partial<AttrRow>)}
                      className="mf-input" style={{ width: "auto", padding: "4px 8px", fontSize: "0.8rem" }}
                    >
                      {ATTRIBUTE_FIELDS.map((f) => <option key={f.value} value={f.value}>{f.label}</option>)}
                    </select>
                    {row.field === "custom" && (
                      <input
                        value={row.customField}
                        onChange={(e) => updateRow(row.id, { customField: e.target.value } as Partial<AttrRow>)}
                        placeholder="attribute key"
                        className="mf-input" style={{ width: 120, padding: "4px 8px", fontSize: "0.8rem" }}
                      />
                    )}
                    <select
                      value={row.op}
                      onChange={(e) => updateRow(row.id, { op: e.target.value as Op } as Partial<AttrRow>)}
                      className="mf-input" style={{ width: "auto", padding: "4px 8px", fontSize: "0.8rem" }}
                    >
                      {OPS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                    {row.op !== "exists" && (
                      row.field === "status" ? (
                        <select
                          value={row.value}
                          onChange={(e) => updateRow(row.id, { value: e.target.value } as Partial<AttrRow>)}
                          className="mf-input" style={{ width: "auto", padding: "4px 8px", fontSize: "0.8rem" }}
                        >
                          {STATUS_VALUES.map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      ) : (
                        <input
                          value={row.value}
                          onChange={(e) => updateRow(row.id, { value: e.target.value } as Partial<AttrRow>)}
                          placeholder="value"
                          className="mf-input" style={{ width: 120, padding: "4px 8px", fontSize: "0.8rem" }}
                        />
                      )
                    )}
                  </>
                )}

                {row.kind === "tag" && (
                  <>
                    <span className="text-xs" style={{ color: "var(--color-ink-muted)" }}>Tagged</span>
                    {tagNames.length > 0 ? (
                      <select
                        value={row.tagName}
                        onChange={(e) => updateRow(row.id, { tagName: e.target.value } as Partial<TagRow>)}
                        className="mf-input" style={{ width: "auto", padding: "4px 8px", fontSize: "0.8rem" }}
                      >
                        {tagNames.map((t) => <option key={t} value={t}>{t}</option>)}
                      </select>
                    ) : (
                      <input
                        value={row.tagName}
                        onChange={(e) => updateRow(row.id, { tagName: e.target.value } as Partial<TagRow>)}
                        placeholder="tag name"
                        className="mf-input" style={{ width: 120, padding: "4px 8px", fontSize: "0.8rem" }}
                      />
                    )}
                  </>
                )}

                {row.kind === "event_count" && (
                  <>
                    <select
                      value={row.eventType}
                      onChange={(e) => updateRow(row.id, { eventType: e.target.value } as Partial<EventRow>)}
                      className="mf-input" style={{ width: "auto", padding: "4px 8px", fontSize: "0.8rem" }}
                    >
                      {EVENT_TYPES.map((t) => <option key={t} value={t}>{t.replace(/_/g, " ").toLowerCase()}</option>)}
                    </select>
                    <span className="text-xs" style={{ color: "var(--color-ink-muted)" }}>count</span>
                    <select
                      value={row.op}
                      onChange={(e) => updateRow(row.id, { op: e.target.value as Op } as Partial<EventRow>)}
                      className="mf-input" style={{ width: "auto", padding: "4px 8px", fontSize: "0.8rem" }}
                    >
                      {OPS.filter((o) => o.value !== "exists" && o.value !== "contains").map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                    </select>
                    <input
                      value={row.value}
                      onChange={(e) => updateRow(row.id, { value: e.target.value } as Partial<EventRow>)}
                      type="number"
                      className="mf-input" style={{ width: 60, padding: "4px 8px", fontSize: "0.8rem" }}
                    />
                    <span className="text-xs" style={{ color: "var(--color-ink-muted)" }}>in last</span>
                    <input
                      value={row.withinDays}
                      onChange={(e) => updateRow(row.id, { withinDays: e.target.value } as Partial<EventRow>)}
                      type="number"
                      placeholder="days"
                      className="mf-input" style={{ width: 70, padding: "4px 8px", fontSize: "0.8rem" }}
                    />
                    <span className="text-xs" style={{ color: "var(--color-ink-muted)" }}>days (optional)</span>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setRows((rs) => rs.filter((r) => r.id !== row.id))}
                  className="ml-auto"
                  style={{ color: "var(--color-ink-faint)" }}
                  aria-label="Remove condition"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => addRow("attribute")} className="mf-btn mf-btn-secondary" style={{ fontSize: "0.75rem", padding: "4px 10px" }}>
              <Plus size={12} /> Attribute
            </button>
            <button type="button" onClick={() => addRow("tag")} className="mf-btn mf-btn-secondary" style={{ fontSize: "0.75rem", padding: "4px 10px" }}>
              <Plus size={12} /> Tag
            </button>
            <button type="button" onClick={() => addRow("event_count")} className="mf-btn mf-btn-secondary" style={{ fontSize: "0.75rem", padding: "4px 10px" }}>
              <Plus size={12} /> Behavior
            </button>
            <button
              type="button"
              onClick={() => setAdvancedJson(JSON.stringify(rules, null, 2))}
              className="ml-auto text-xs underline"
              style={{ color: "var(--color-ink-faint)" }}
            >
              <Code size={12} className="mr-1 inline" /> Edit as JSON
            </button>
          </div>

          <div className="flex items-center gap-1.5 rounded-md px-2 py-1.5 text-xs" style={{ background: "var(--color-canvas)", color: "var(--color-ink-muted)" }}>
            <Users size={13} />
            {estimating ? "Estimating..." : estimate ? <span><strong style={{ color: "var(--color-ink)" }}>{estimate.count}</strong> contact(s) match right now</span> : "—"}
          </div>
        </>
      ) : (
        <>
          <textarea
            value={advancedJson}
            onChange={(e) => setAdvancedJson(e.target.value)}
            rows={8}
            className="mf-input font-mono text-xs"
          />
          <button
            type="button"
            onClick={() => setAdvancedJson(null)}
            className="self-start text-xs underline"
            style={{ color: "var(--color-ink-faint)" }}
          >
            Back to visual builder
          </button>
        </>
      )}

      <button disabled={loading} className="mf-btn mf-btn-primary self-start">
        <Plus size={14} /> {loading ? "Saving..." : "Create segment"}
      </button>
      {error && <p className="text-sm" style={{ color: "var(--color-error)" }}>{error}</p>}
    </form>
  );
}
