"use client";

import { useState } from "react";
import { Eye, EyeOff, Copy, Check } from "lucide-react";

export function ApiKeyReveal({ apiKey }: { apiKey: string }) {
  const [visible, setVisible] = useState(false);
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(apiKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="flex items-center gap-2 rounded-md p-2" style={{ background: "var(--color-canvas)" }}>
      <code className="flex-1 font-mono text-xs" style={{ color: "var(--color-ink)" }}>
        {visible ? apiKey : "•".repeat(24)}
      </code>
      <button onClick={() => setVisible((v) => !v)} className="shrink-0 rounded p-1" style={{ color: "var(--color-ink-faint)" }} aria-label="Toggle visibility">
        {visible ? <EyeOff size={14} /> : <Eye size={14} />}
      </button>
      <button onClick={handleCopy} className="shrink-0 rounded p-1" style={{ color: "var(--color-ink-faint)" }} aria-label="Copy">
        {copied ? <Check size={14} style={{ color: "var(--color-success)" }} /> : <Copy size={14} />}
      </button>
    </div>
  );
}
