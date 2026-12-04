"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Upload, ArrowRight, ArrowLeft, CheckCircle2, AlertTriangle } from "lucide-react";
import { confirmDialog } from "@/lib/confirm";

type Field = "email" | "firstName" | "lastName" | "phone" | "attribute" | "ignore";

const FIELD_LABELS: Record<Field, string> = {
  email: "Email (required)",
  firstName: "First name",
  lastName: "Last name",
  phone: "Phone",
  attribute: "Custom attribute",
  ignore: "Ignore this column",
};

interface PreviewData {
  headers: string[];
  suggestedMapping: Record<string, Field>;
  sampleRows: Record<string, string>[];
  totalRows: number;
}

interface ImportStats {
  wouldImport: number;
  invalidEmail: number;
  duplicateExisting: number;
  duplicateInFile: number;
  total: number;
}

type Step = "upload" | "map" | "review" | "done";

export function ImportContactsWizard() {
  const router = useRouter();
  const fileInput = useRef<HTMLInputElement>(null);
  const [step, setStep] = useState<Step>("upload");
  const [csv, setCsv] = useState("");
  const [preview, setPreview] = useState<PreviewData | null>(null);
  const [mapping, setMapping] = useState<Record<string, Field>>({});
  const [skipConfirmation, setSkipConfirmation] = useState(false);
  const [stats, setStats] = useState<ImportStats | null>(null);
  const [finalImported, setFinalImported] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFileChosen(e: React.FormEvent) {
    e.preventDefault();
    const file = fileInput.current?.files?.[0];
    if (!file) return;
    setLoading(true);
    setError(null);
    const text = await file.text();
    const res = await fetch("/api/contacts/import/preview", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ csv: text }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(JSON.stringify(data.error));
      return;
    }
    setCsv(text);
    setPreview(data);
    setMapping(data.suggestedMapping);
    setStep("map");
  }

  async function handleReview() {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/contacts/import", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ csv, mapping, skipConfirmation, dryRun: true }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(JSON.stringify(data.error));
      return;
    }
    setStats(data);
    setStep("review");
  }

  async function handleConfirm() {
    if (
      skipConfirmation &&
      !(await confirmDialog(
        "You're about to mark all imported contacts as already subscribed, with no confirmation email. Only do this for people who have already agreed to receive emails from you. Continue?",
      ))
    ) {
      return;
    }
    setLoading(true);
    setError(null);
    const res = await fetch("/api/contacts/import", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ csv, mapping, skipConfirmation, dryRun: false }),
    });
    const data = await res.json();
    setLoading(false);
    if (!res.ok) {
      setError(JSON.stringify(data.error));
      return;
    }
    setFinalImported(data.imported);
    setStep("done");
    router.refresh();
  }

  function reset() {
    setStep("upload");
    setCsv("");
    setPreview(null);
    setMapping({});
    setStats(null);
    setFinalImported(null);
    setError(null);
    setSkipConfirmation(false);
    if (fileInput.current) fileInput.current.value = "";
  }

  const emailMapped = Object.values(mapping).includes("email");

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-2 text-xs" style={{ color: "var(--color-ink-muted)" }}>
        {(["upload", "map", "review"] as Step[]).map((s, i) => (
          <span key={s} className="flex items-center gap-2">
            <span
              className="flex h-5 w-5 items-center justify-center rounded-full text-[10px] font-medium"
              style={{
                background: step === s || (step === "done" && s === "review") ? "var(--color-accent)" : "var(--color-canvas)",
                color: step === s || (step === "done" && s === "review") ? "white" : "var(--color-ink-muted)",
              }}
            >
              {i + 1}
            </span>
            {s === "upload" ? "Upload" : s === "map" ? "Map columns" : "Review & confirm"}
            {i < 2 && <ArrowRight size={12} />}
          </span>
        ))}
      </div>

      {step === "upload" && (
        <form onSubmit={handleFileChosen} className="flex items-end gap-2">
          <div>
            <label className="mb-1 block text-xs" style={{ color: "var(--color-ink-muted)" }}>
              Any CSV with an email column — you&apos;ll map the rest next
            </label>
            <input ref={fileInput} type="file" accept=".csv" required className="text-sm" />
          </div>
          <button disabled={loading} className="mf-btn mf-btn-secondary">
            <Upload size={14} /> {loading ? "Reading..." : "Next: map columns"}
          </button>
        </form>
      )}

      {step === "map" && preview && (
        <div className="flex flex-col gap-3">
          <p className="text-xs" style={{ color: "var(--color-ink-muted)" }}>
            {preview.totalRows} rows found. Tell us what each column means.
          </p>
          <div className="mf-card overflow-x-auto p-0">
            <table className="mf-table">
              <thead>
                <tr>
                  <th>Column</th>
                  <th>Sample value</th>
                  <th>Maps to</th>
                </tr>
              </thead>
              <tbody>
                {preview.headers.map((h) => (
                  <tr key={h}>
                    <td className="font-medium">{h}</td>
                    <td style={{ color: "var(--color-ink-muted)" }}>{preview.sampleRows[0]?.[h] || "—"}</td>
                    <td>
                      <select
                        value={mapping[h] ?? "ignore"}
                        onChange={(e) => setMapping((m) => ({ ...m, [h]: e.target.value as Field }))}
                        className="mf-input"
                        style={{ padding: "4px 8px", fontSize: "0.8rem" }}
                      >
                        {Object.entries(FIELD_LABELS).map(([value, label]) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!emailMapped && (
            <p className="flex items-center gap-1.5 text-xs" style={{ color: "var(--color-warning)" }}>
              <AlertTriangle size={13} /> Map one column to &quot;Email&quot; to continue.
            </p>
          )}
          <div className="flex gap-2">
            <button onClick={() => setStep("upload")} className="mf-btn mf-btn-secondary">
              <ArrowLeft size={14} /> Back
            </button>
            <button disabled={!emailMapped || loading} onClick={handleReview} className="mf-btn mf-btn-primary">
              {loading ? "Checking..." : "Next: review"} <ArrowRight size={14} />
            </button>
          </div>
        </div>
      )}

      {step === "review" && stats && (
        <div className="flex flex-col gap-3">
          <div className="mf-card flex flex-col gap-1.5 p-4 text-sm">
            <div><strong style={{ color: "var(--color-ink)" }}>{stats.wouldImport}</strong> contact(s) will be imported</div>
            {stats.duplicateExisting > 0 && (
              <div style={{ color: "var(--color-ink-muted)" }}>{stats.duplicateExisting} already in your contacts — skipped</div>
            )}
            {stats.duplicateInFile > 0 && (
              <div style={{ color: "var(--color-ink-muted)" }}>{stats.duplicateInFile} duplicate rows within the file — skipped</div>
            )}
            {stats.invalidEmail > 0 && (
              <div style={{ color: "var(--color-error)" }}>{stats.invalidEmail} rows had no valid email — skipped</div>
            )}
          </div>
          <label className="flex items-center gap-2 text-xs" style={{ color: "var(--color-ink-muted)" }}>
            <input type="checkbox" checked={skipConfirmation} onChange={(e) => setSkipConfirmation(e.target.checked)} />
            These are existing contacts who already agreed to receive emails — skip the confirmation email and mark them subscribed immediately
          </label>
          <div className="flex gap-2">
            <button onClick={() => setStep("map")} className="mf-btn mf-btn-secondary">
              <ArrowLeft size={14} /> Back
            </button>
            <button disabled={loading || stats.wouldImport === 0} onClick={handleConfirm} className="mf-btn mf-btn-primary">
              {loading ? "Importing..." : `Import ${stats.wouldImport} contact(s)`}
            </button>
          </div>
        </div>
      )}

      {step === "done" && (
        <div className="mf-card flex items-center gap-2 p-4 text-sm">
          <CheckCircle2 size={16} style={{ color: "var(--color-success)" }} />
          Imported {finalImported} contact(s).
          <button onClick={reset} className="mf-btn mf-btn-secondary ml-auto">Import another file</button>
        </div>
      )}

      {error && <p className="text-sm" style={{ color: "var(--color-error)" }}>{error}</p>}
    </div>
  );
}
