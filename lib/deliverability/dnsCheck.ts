import { resolveTxt } from "node:dns/promises";

export interface DnsCheckResult {
  found: boolean;
  record?: string;
  error?: string;
}

async function lookupTxt(hostname: string): Promise<string[]> {
  try {
    const records = await resolveTxt(hostname);
    return records.map((parts) => parts.join(""));
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOTFOUND" || code === "ENODATA") return [];
    throw err;
  }
}

/** Real DNS lookup — no API key, no third-party service, just the standard DNS TXT record check every SPF validator does. */
export async function checkSpf(domain: string): Promise<DnsCheckResult> {
  try {
    const records = await lookupTxt(domain);
    const spf = records.find((r) => r.toLowerCase().startsWith("v=spf1"));
    return spf ? { found: true, record: spf } : { found: false };
  } catch (err) {
    return { found: false, error: (err as Error).message };
  }
}

/** Real DNS lookup for the _dmarc.<domain> TXT record. */
export async function checkDmarc(domain: string): Promise<DnsCheckResult> {
  try {
    const records = await lookupTxt(`_dmarc.${domain}`);
    const dmarc = records.find((r) => r.toLowerCase().startsWith("v=dmarc1"));
    return dmarc ? { found: true, record: dmarc } : { found: false };
  } catch (err) {
    return { found: false, error: (err as Error).message };
  }
}
