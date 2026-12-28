import "server-only";

import { createHmac } from "node:crypto";
import { trustedClientAddress } from "@/lib/auth/client-address";
import { headers } from "next/headers";

import { pool } from "@/db";
import { getServerEnvironment } from "@/lib/env/server";

const WINDOW_MS = 15 * 60 * 1_000;

export async function enforceCustomerAuthRateLimit(
  action: "login" | "signup" | "forgot" | "reset",
  discriminator: string,
  maximumRequests: number,
): Promise<boolean> {
  const address = trustedClientAddress(await headers());
  const accountAllowed = await incrementBucket(`${action}:account:${discriminator.toLowerCase()}`, maximumRequests);
  if (!accountAllowed || !address) return accountAllowed;
  return incrementBucket(`${action}:address:${address}`, maximumRequests * 5);
}

async function incrementBucket(key: string, maximumRequests: number) {
  const keyHash = createHmac("sha256", getServerEnvironment().NEON_AUTH_COOKIE_SECRET)
    .update(`customer-auth:${key}`)
    .digest("hex");
  const result = await pool.query<{ request_count: number }>(
    `INSERT INTO checkout_rate_limits
       (key_hash, window_started_at, request_count, created_at, updated_at)
     VALUES ($1, now(), 1, now(), now())
     ON CONFLICT (key_hash) DO UPDATE SET
       request_count = CASE
         WHEN checkout_rate_limits.window_started_at <= now() - ($2 * interval '1 millisecond') THEN 1
         ELSE checkout_rate_limits.request_count + 1
       END,
       window_started_at = CASE
         WHEN checkout_rate_limits.window_started_at <= now() - ($2 * interval '1 millisecond') THEN now()
         ELSE checkout_rate_limits.window_started_at
       END,
       updated_at = now()
     RETURNING request_count`,
    [keyHash, WINDOW_MS],
  );
  return (result.rows[0]?.request_count ?? maximumRequests + 1) <= maximumRequests;
}
