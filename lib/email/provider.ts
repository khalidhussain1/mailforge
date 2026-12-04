export interface SendEmailParams {
  to: string;
  toName?: string;
  fromEmail: string;
  fromName: string;
  subject: string;
  html: string;
  /** RFC 8058 unsubscribe header value, e.g. "<mailto:unsub@x.com>, <https://.../unsubscribe/TOKEN>" */
  listUnsubscribeHeader: string;
  /** Echoed back on every Brevo webhook event for this message (bounce, spam, click, ...) so the
   * webhook handler can correlate an async delivery event back to the exact CampaignRecipient or
   * AutomationEmailLog row it belongs to, instead of guessing from the recipient's email alone. */
  tags?: string[];
}

export interface EmailProvider {
  send(params: SendEmailParams): Promise<{ providerMessageId?: string }>;
}

/**
 * Brevo (formerly Sendinblue) free tier: 300 emails/day, no cost.
 * https://developers.brevo.com/reference/sendtransacemail
 */
class BrevoProvider implements EmailProvider {
  constructor(private apiKey: string) {}

  async send(params: SendEmailParams): Promise<{ providerMessageId?: string }> {
    const res = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": this.apiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { email: params.fromEmail, name: params.fromName },
        to: [{ email: params.to, name: params.toName }],
        subject: params.subject,
        htmlContent: params.html,
        headers: {
          "List-Unsubscribe": params.listUnsubscribeHeader,
          "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
        },
        ...(params.tags ? { tags: params.tags } : {}),
      }),
    });

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`Brevo send failed (${res.status}): ${body}`);
    }

    const data = (await res.json()) as { messageId?: string };
    return { providerMessageId: data.messageId };
  }
}

/** Dev-only fallback: logs instead of sending, so local dev works with zero API keys. */
class ConsoleProvider implements EmailProvider {
  async send(params: SendEmailParams): Promise<{ providerMessageId?: string }> {
    console.log("--- [console email provider] ---");
    console.log(`To: ${params.to}`);
    console.log(`Subject: ${params.subject}`);
    console.log(`List-Unsubscribe: ${params.listUnsubscribeHeader}`);
    console.log(params.html.slice(0, 500));
    console.log("--- end email ---");
    return { providerMessageId: `console-${Date.now()}` };
  }
}

let cached: EmailProvider | null = null;

export function getEmailProvider(): EmailProvider {
  if (cached) return cached;
  const apiKey = process.env.BREVO_API_KEY;
  cached = apiKey ? new BrevoProvider(apiKey) : new ConsoleProvider();
  return cached;
}
