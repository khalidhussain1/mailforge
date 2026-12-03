"use client";

import { useCallback, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, LayoutGrid, Code2, Blocks } from "lucide-react";
import { STARTER_TEMPLATES } from "@/lib/templates/library";
import { EmailBlockBuilder } from "@/components/EmailBlockBuilder";

type Mode = "starter" | "html" | "visual";

export function CreateTemplateForm() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("starter");
  const [name, setName] = useState("");
  const [subject, setSubject] = useState("");
  const [htmlBody, setHtmlBody] = useState("");
  const [visualHtml, setVisualHtml] = useState("");
  const [aiPromptHint, setAiPromptHint] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const categories = useMemo(() => {
    const map = new Map<string, typeof STARTER_TEMPLATES>();
    for (const t of STARTER_TEMPLATES) {
      const list = map.get(t.category) ?? [];
      list.push(t);
      map.set(t.category, list);
    }
    return Array.from(map.entries());
  }, []);

  function applyStarter(t: (typeof STARTER_TEMPLATES)[number]) {
    setName(t.name);
    setSubject(t.subject);
    setHtmlBody(t.htmlBody);
  }

  const handleVisualHtmlChange = useCallback((html: string) => setVisualHtml(html), []);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const finalHtml = mode === "visual" ? visualHtml : htmlBody;
    const res = await fetch("/api/templates", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name, subject, htmlBody: finalHtml, aiPromptHint: aiPromptHint || undefined }),
    });
    setLoading(false);
    if (!res.ok) {
      const data = await res.json();
      setError(JSON.stringify(data.error));
      return;
    }
    setName("");
    setSubject("");
    setHtmlBody("");
    setAiPromptHint("");
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex gap-1 rounded-lg border p-1" style={{ borderColor: "var(--color-border)", width: "fit-content" }}>
        <button
          type="button"
          onClick={() => setMode("starter")}
          className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium"
          style={mode === "starter" ? { background: "var(--color-accent)", color: "white" } : { color: "var(--color-ink-muted)" }}
        >
          <LayoutGrid size={13} /> Template library
        </button>
        <button
          type="button"
          onClick={() => setMode("visual")}
          className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium"
          style={mode === "visual" ? { background: "var(--color-accent)", color: "white" } : { color: "var(--color-ink-muted)" }}
        >
          <Blocks size={13} /> Visual builder
        </button>
        <button
          type="button"
          onClick={() => setMode("html")}
          className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium"
          style={mode === "html" ? { background: "var(--color-accent)", color: "white" } : { color: "var(--color-ink-muted)" }}
        >
          <Code2 size={13} /> HTML code
        </button>
      </div>

      {mode === "starter" && (
        <div className="flex flex-col gap-2">
          {categories.map(([category, templates]) => (
            <div key={category}>
              <div className="mb-1 text-[11px] font-medium uppercase tracking-wide" style={{ color: "var(--color-ink-faint)" }}>{category}</div>
              <div className="flex flex-wrap gap-1.5">
                {templates.map((t) => (
                  <button
                    key={t.name}
                    type="button"
                    onClick={() => { applyStarter(t); setMode("html"); }}
                    className="mf-btn mf-btn-secondary"
                    style={{ fontSize: "0.75rem", padding: "4px 10px" }}
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {mode === "visual" && (
        <div>
          <p className="mb-3 text-xs" style={{ color: "var(--color-ink-muted)" }}>
            Add blocks, drag the grip handle to reorder, edit each block&apos;s content. The HTML is generated automatically.
          </p>
          <EmailBlockBuilder onHtmlChange={handleVisualHtmlChange} />
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col gap-2 border-t pt-3" style={{ borderColor: "var(--color-border)" }}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Template name" required className="mf-input" />
        <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject line (supports {{firstName}})" required className="mf-input" />
        {mode === "html" && (
          <textarea
            value={htmlBody}
            onChange={(e) => setHtmlBody(e.target.value)}
            placeholder={"Email HTML body, e.g. <p>Hi {{firstName}}, ...</p>"}
            rows={8}
            required
            className="mf-input font-mono text-xs"
          />
        )}
        <input
          value={aiPromptHint}
          onChange={(e) => setAiPromptHint(e.target.value)}
          placeholder="Optional: AI personalization instruction (requires Ollama or an AI API key configured)"
          className="mf-input"
        />
        <button disabled={loading} className="mf-btn mf-btn-primary self-start">
          <Plus size={14} /> {loading ? "Saving..." : "Create template"}
        </button>
        {error && <p className="text-sm" style={{ color: "var(--color-error)" }}>{error}</p>}
      </form>
    </div>
  );
}
