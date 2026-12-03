export interface BrevoAccountInfo {
  connected: boolean;
  email?: string;
  plan?: { type: string; credits?: number }[];
  error?: string;
}

/** Real call to Brevo's own account API — not a guess, whatever it returns is what Brevo actually reports. */
export async function getBrevoAccountInfo(): Promise<BrevoAccountInfo> {
  const apiKey = process.env.BREVO_API_KEY;
  if (!apiKey) return { connected: false, error: "BREVO_API_KEY is not set — emails are only logged to the console, not actually sent." };

  try {
    const res = await fetch("https://api.brevo.com/v3/account", {
      headers: { "api-key": apiKey, accept: "application/json" },
      cache: "no-store",
    });
    if (!res.ok) {
      return { connected: false, error: `Brevo returned ${res.status}` };
    }
    const data = await res.json();
    return {
      connected: true,
      email: data.email,
      plan: Array.isArray(data.plan) ? data.plan.map((p: { type: string; credits?: number }) => ({ type: p.type, credits: p.credits })) : undefined,
    };
  } catch (err) {
    return { connected: false, error: (err as Error).message };
  }
}
