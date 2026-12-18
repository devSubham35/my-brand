const POSTGRES_PROTOCOLS = new Set(["postgres:", "postgresql:"]);

/** Keep certificate and hostname verification explicit across pg upgrades. */
export function withVerifiedPostgresSsl(connectionString: string): string {
  const url = new URL(connectionString);
  if (!POSTGRES_PROTOCOLS.has(url.protocol)) {
    throw new Error("A PostgreSQL connection URL is required.");
  }

  const sslMode = url.searchParams.get("sslmode");
  if (!sslMode || ["prefer", "require", "verify-ca"].includes(sslMode)) {
    url.searchParams.set("sslmode", "verify-full");
  }

  return url.toString();
}
