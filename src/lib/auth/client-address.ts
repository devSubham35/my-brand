import { isIP } from "node:net";

// Trust only headers supplied by the configured ingress. Self-hosted deployments
// may opt in after preventing direct origin access and overwriting the header.
export function trustedClientAddress(headers: Headers): string | undefined {
  const header = process.env.VERCEL === "1" ? "x-vercel-forwarded-for" : process.env.TRUSTED_CLIENT_IP_HEADER;
  if (!header) return undefined;
  const value = headers.get(header)?.trim();
  return value && isIP(value) ? value : undefined;
}
