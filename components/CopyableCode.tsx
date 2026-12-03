"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";

export function CopyableCode({ value, multiline }: { value: string; multiline?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(value);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="flex items-start gap-2 rounded-md p-2" style={{ background: "var(--color-canvas)" }}>
      <pre className={`flex-1 overflow-x-auto font-mono text-xs ${multiline ? "whitespace-pre-wrap" : "whitespace-pre"}`} style={{ color: "var(--color-ink)" }}>
        {value}
      </pre>
      <button onClick={handleCopy} className="shrink-0 rounded p-1" style={{ color: "var(--color-ink-faint)" }} aria-label="Copy">
        {copied ? <Check size={14} style={{ color: "var(--color-success)" }} /> : <Copy size={14} />}
      </button>
    </div>
  );
}
