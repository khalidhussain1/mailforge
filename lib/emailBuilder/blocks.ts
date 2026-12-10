export type Block =
  | { id: string; type: "heading"; text: string }
  | { id: string; type: "paragraph"; text: string }
  | { id: string; type: "image"; src: string; alt: string }
  | { id: string; type: "button"; text: string; href: string }
  | { id: string; type: "divider" }
  | { id: string; type: "spacer"; height: number }
  | { id: string; type: "social"; facebook: string; instagram: string; telegram: string };

export type BlockType = Block["type"];

export const BLOCK_LABELS: Record<BlockType, string> = {
  heading: "Heading",
  paragraph: "Text",
  image: "Image",
  button: "Button",
  divider: "Divider",
  spacer: "Spacer",
  social: "Social links",
};

let counter = 0;
function newId(): string {
  counter += 1;
  return `blk-${Date.now()}-${counter}`;
}

export function createBlock(type: BlockType): Block {
  const id = newId();
  switch (type) {
    case "heading":
      return { id, type, text: "Your heading here" };
    case "paragraph":
      return { id, type, text: "Hi {{firstName}}, write your message here." };
    case "image":
      return { id, type, src: "", alt: "" };
    case "button":
      return { id, type, text: "Click here", href: "https://" };
    case "divider":
      return { id, type };
    case "spacer":
      return { id, type, height: 24 };
    case "social":
      return { id, type, facebook: "", instagram: "", telegram: "https://t.me/stella051811" };
  }
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function renderBlock(block: Block): string {
  switch (block.type) {
    case "heading":
      return `<h2 style="margin:0 0 16px;font-size:22px;font-weight:600;color:#111827;font-family:sans-serif">${escapeHtml(block.text)}</h2>`;
    case "paragraph":
      return `<p style="margin:0 0 16px;font-size:15px;line-height:1.6;color:#374151;font-family:sans-serif">${escapeHtml(block.text).replace(/\n/g, "<br/>")}</p>`;
    case "image":
      return block.src
        ? `<img src="${escapeHtml(block.src)}" alt="${escapeHtml(block.alt)}" style="max-width:100%;display:block;margin:0 0 16px" />`
        : "";
    case "button":
      return `<p style="margin:0 0 16px"><a href="${escapeHtml(block.href)}" style="display:inline-block;padding:12px 24px;background:#4f46e5;color:#fff;border-radius:6px;text-decoration:none;font-weight:600;font-family:sans-serif">${escapeHtml(block.text)}</a></p>`;
    case "divider":
      return `<hr style="border:none;border-top:1px solid #e5e7eb;margin:16px 0" />`;
    case "spacer":
      return `<div style="height:${block.height}px"></div>`;
    case "social":
    {
      // Only channels with a URL filled in are shown.
      const links = [
        { url: block.facebook, label: "Facebook", color: "#1877f2" },
        { url: block.instagram, label: "Instagram", color: "#e4405f" },
        { url: block.telegram, label: "Telegram", color: "#229ed9" },
      ]
        .filter((l) => l.url.trim())
        .map((l) => `<a href="${escapeHtml(l.url.trim())}" style="color:${l.color};text-decoration:none">${l.label}</a>`);
      if (links.length === 0) return "";
      return `<p style="margin:16px 0 0;font-size:13px;color:#6b7280;font-family:sans-serif">
  Stay connected:
  ${links.join(" ·\n  ")}
</p>`;
    }
  }
}

/** Composes blocks into a single HTML email body — merge tags like {{firstName}} pass through untouched. */
export function renderBlocksToHtml(blocks: Block[]): string {
  return `<div style="max-width:560px;margin:0 auto;padding:24px">\n${blocks.map(renderBlock).join("\n")}\n</div>`;
}
