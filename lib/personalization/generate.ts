import type { Contact } from "@prisma/client";

interface PersonalizeInput {
  subject: string;
  html: string;
  /** Optional hint describing tone/goal, used only when an AI backend is configured. */
  aiPromptHint?: string | null;
  contact: Contact;
}

/** Always-available merge-tag interpolation: {{firstName}}, {{lastName}}, {{attributes.X}}. */
function interpolate(text: string, contact: Contact): string {
  const attrs = (contact.attributes as Record<string, unknown>) ?? {};
  return text.replace(/\{\{\s*([\w.]+)\s*\}\}/g, (_match, path: string) => {
    if (path === "firstName") return contact.firstName ?? "there";
    if (path === "lastName") return contact.lastName ?? "";
    if (path.startsWith("attributes.")) {
      const key = path.slice("attributes.".length);
      return String(attrs[key] ?? "");
    }
    return "";
  });
}

interface AiBackend {
  complete(prompt: string): Promise<string>;
}

/** Self-hosted, free: run `ollama pull llama3.1` then `ollama serve`. No API key needed. */
class OllamaBackend implements AiBackend {
  constructor(private baseUrl: string, private model: string) {}

  async complete(prompt: string): Promise<string> {
    const res = await fetch(`${this.baseUrl}/api/generate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ model: this.model, prompt, stream: false }),
    });
    if (!res.ok) throw new Error(`Ollama request failed (${res.status})`);
    const data = (await res.json()) as { response: string };
    return data.response.trim();
  }
}

class OpenAiCompatibleBackend implements AiBackend {
  constructor(private baseUrl: string, private apiKey: string, private model: string) {}

  async complete(prompt: string): Promise<string> {
    const res = await fetch(`${this.baseUrl}/chat/completions`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({
        model: this.model,
        messages: [{ role: "user", content: prompt }],
        temperature: 0.7,
      }),
    });
    if (!res.ok) throw new Error(`AI request failed (${res.status})`);
    const data = (await res.json()) as { choices: { message: { content: string } }[] };
    return data.choices[0]?.message.content?.trim() ?? "";
  }
}

function getAiBackend(): AiBackend | null {
  if (process.env.AI_API_KEY && process.env.AI_BASE_URL) {
    return new OpenAiCompatibleBackend(
      process.env.AI_BASE_URL,
      process.env.AI_API_KEY,
      process.env.AI_MODEL ?? "gpt-4o-mini",
    );
  }
  if (process.env.OLLAMA_BASE_URL !== "off") {
    return new OllamaBackend(process.env.OLLAMA_BASE_URL ?? "http://localhost:11434", process.env.OLLAMA_MODEL ?? "llama3.1");
  }
  return null;
}

/**
 * Produces the email to actually send: merge tags always apply; an AI rewrite pass
 * (local Ollama by default, or an OpenAI-compatible API if configured) runs only when
 * `aiPromptHint` is set on the template, so cost/latency are opt-in per template.
 */
export async function personalizeEmail(input: PersonalizeInput): Promise<{ subject: string; html: string }> {
  const subject = interpolate(input.subject, input.contact);
  const html = interpolate(input.html, input.contact);

  if (!input.aiPromptHint) {
    return { subject, html };
  }

  const backend = getAiBackend();
  if (!backend) {
    return { subject, html };
  }

  try {
    const prompt = [
      "Rewrite this marketing email body to be more personalized for the recipient described below.",
      "Keep all HTML tags intact. Keep roughly the same length. Do not invent facts not provided.",
      `Instruction: ${input.aiPromptHint}`,
      `Recipient first name: ${input.contact.firstName ?? "unknown"}`,
      `Recipient attributes: ${JSON.stringify(input.contact.attributes)}`,
      `Email body:\n${html}`,
    ].join("\n");
    const rewritten = await backend.complete(prompt);
    return { subject, html: rewritten || html };
  } catch (err) {
    console.error("AI personalization failed, falling back to merge-tag version:", err);
    return { subject, html };
  }
}
