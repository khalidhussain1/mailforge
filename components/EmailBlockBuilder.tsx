"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { GripVertical, Trash2, Plus } from "lucide-react";
import { type Block, type BlockType, BLOCK_LABELS, createBlock, renderBlocksToHtml } from "@/lib/emailBuilder/blocks";

const BLOCK_TYPES = Object.keys(BLOCK_LABELS) as BlockType[];

function BlockEditor({ block, onChange }: { block: Block; onChange: (patch: Partial<Block>) => void }) {
  const inputClass = "mf-input";
  switch (block.type) {
    case "heading":
    case "paragraph":
      return block.type === "heading" ? (
        <input value={block.text} onChange={(e) => onChange({ text: e.target.value } as Partial<Block>)} className={inputClass} placeholder="Heading text" />
      ) : (
        <textarea value={block.text} onChange={(e) => onChange({ text: e.target.value } as Partial<Block>)} rows={3} className={inputClass} placeholder="Paragraph text" />
      );
    case "image":
      return (
        <div className="flex flex-col gap-1.5">
          <input value={block.src} onChange={(e) => onChange({ src: e.target.value } as Partial<Block>)} className={inputClass} placeholder="Image URL (https://...)" />
          <input value={block.alt} onChange={(e) => onChange({ alt: e.target.value } as Partial<Block>)} className={inputClass} placeholder="Alt text" />
        </div>
      );
    case "button":
      return (
        <div className="flex flex-col gap-1.5">
          <input value={block.text} onChange={(e) => onChange({ text: e.target.value } as Partial<Block>)} className={inputClass} placeholder="Button text" />
          <input value={block.href} onChange={(e) => onChange({ href: e.target.value } as Partial<Block>)} className={inputClass} placeholder="Link URL" />
        </div>
      );
    case "divider":
      return <p className="text-xs" style={{ color: "var(--color-ink-faint)" }}>A horizontal line — nothing to configure.</p>;
    case "spacer":
      return (
        <div className="flex items-center gap-2">
          <input
            type="number" min={4} max={120}
            value={block.height}
            onChange={(e) => onChange({ height: Number(e.target.value) || 24 } as Partial<Block>)}
            className={inputClass} style={{ width: 90 }}
          />
          <span className="text-xs" style={{ color: "var(--color-ink-muted)" }}>pixels tall</span>
        </div>
      );
    case "social":
      return (
        <div className="flex flex-col gap-1.5">
          <input value={block.facebook} onChange={(e) => onChange({ facebook: e.target.value } as Partial<Block>)} className={inputClass} placeholder="Facebook URL" />
          <input value={block.instagram} onChange={(e) => onChange({ instagram: e.target.value } as Partial<Block>)} className={inputClass} placeholder="Instagram URL" />
          <input value={block.telegram} onChange={(e) => onChange({ telegram: e.target.value } as Partial<Block>)} className={inputClass} placeholder="Telegram URL" />
        </div>
      );
  }
}

export function EmailBlockBuilder({ onHtmlChange }: { onHtmlChange: (html: string) => void }) {
  const [blocks, setBlocks] = useState<Block[]>([]);
  const dragIndex = useRef<number | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);

  const html = useMemo(() => renderBlocksToHtml(blocks), [blocks]);
  useEffect(() => {
    onHtmlChange(html);
  }, [html, onHtmlChange]);

  function addBlock(type: BlockType) {
    setBlocks((bs) => [...bs, createBlock(type)]);
  }
  function updateBlock(id: string, patch: Partial<Block>) {
    setBlocks((bs) => bs.map((b) => (b.id === id ? ({ ...b, ...patch } as Block) : b)));
  }
  function removeBlock(id: string) {
    setBlocks((bs) => bs.filter((b) => b.id !== id));
  }

  function handleDrop(targetIndex: number) {
    const from = dragIndex.current;
    dragIndex.current = null;
    setDragOverIndex(null);
    if (from === null || from === targetIndex) return;
    setBlocks((bs) => {
      const copy = [...bs];
      const [moved] = copy.splice(from, 1);
      copy.splice(from < targetIndex ? targetIndex - 1 : targetIndex, 0, moved);
      return copy;
    });
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap gap-1.5">
          {BLOCK_TYPES.map((t) => (
            <button key={t} type="button" onClick={() => addBlock(t)} className="mf-btn mf-btn-secondary" style={{ fontSize: "0.75rem", padding: "4px 10px" }}>
              <Plus size={12} /> {BLOCK_LABELS[t]}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2">
          {blocks.map((block, i) => (
            <div
              key={block.id}
              draggable
              onDragStart={() => { dragIndex.current = i; }}
              onDragOver={(e) => { e.preventDefault(); setDragOverIndex(i); }}
              onDragLeave={() => setDragOverIndex((cur) => (cur === i ? null : cur))}
              onDrop={() => handleDrop(i)}
              onDragEnd={() => { dragIndex.current = null; setDragOverIndex(null); }}
              className="rounded-md border p-2.5"
              style={{
                borderColor: dragOverIndex === i ? "var(--color-accent)" : "var(--color-border)",
                background: "var(--color-canvas)",
              }}
            >
              <div className="mb-2 flex items-center gap-2">
                <span className="cursor-grab" style={{ color: "var(--color-ink-faint)" }} aria-label="Drag to reorder">
                  <GripVertical size={14} />
                </span>
                <span className="text-xs font-medium" style={{ color: "var(--color-ink)" }}>{BLOCK_LABELS[block.type]}</span>
                <button type="button" onClick={() => removeBlock(block.id)} className="ml-auto" style={{ color: "var(--color-ink-faint)" }} aria-label="Remove block">
                  <Trash2 size={13} />
                </button>
              </div>
              <BlockEditor block={block} onChange={(patch) => updateBlock(block.id, patch)} />
            </div>
          ))}
          {blocks.length === 0 && (
            <p className="rounded-md border border-dashed p-6 text-center text-xs" style={{ borderColor: "var(--color-border)", color: "var(--color-ink-faint)" }}>
              Add a block above to start building your email.
            </p>
          )}
        </div>
      </div>

      <div>
        <div className="mb-1.5 text-xs font-medium" style={{ color: "var(--color-ink-muted)" }}>Live preview</div>
        <div className="overflow-hidden rounded-md border" style={{ borderColor: "var(--color-border)" }}>
          <iframe srcDoc={html} title="Email preview" style={{ width: "100%", height: 480, border: "none", background: "white" }} />
        </div>
      </div>
    </div>
  );
}
