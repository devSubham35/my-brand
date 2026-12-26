import { createHmac } from "node:crypto";
import { pool } from "@/db";
import { getServerEnvironment } from "@/lib/env/server";

import { codeDigest } from "./challenge";

export async function resetCodeValid(id: string, code: string) {
  const result = await pool.query(
    "SELECT 1 FROM admin_codes WHERE admin_id=$1 AND purpose='reset' AND code_hash=$2 AND expires_at>now()",
    [id, codeDigest(id, "reset", code)]);
  return !!result.rowCount;
}

function cooldownKey(email: string) {
  return createHmac("sha256", getServerEnvironment().NEON_AUTH_COOKIE_SECRET)
    .update("admin-password-reset:" + email).digest("hex");
}

export async function reserveResetEmail(email: string) {
  const result = await pool.query(
    `INSERT INTO checkout_rate_limits (key_hash,window_started_at,request_count,created_at,updated_at)
     VALUES ($1,now(),1,now(),now())
     ON CONFLICT (key_hash) DO UPDATE SET window_started_at=now(),updated_at=now()
     WHERE checkout_rate_limits.window_started_at <= now()-interval '2 minutes'
     RETURNING key_hash`, [cooldownKey(email)]);
  return Boolean(result.rowCount);
}

export async function resetWaitSeconds(email: string) {
  const { rows } = await pool.query<{ seconds: number }>(
    `SELECT greatest(0,ceil(extract(epoch FROM window_started_at+interval '2 minutes'-now())))::int AS seconds
     FROM checkout_rate_limits WHERE key_hash=$1`, [cooldownKey(email)]);
  return rows[0]?.seconds ?? 0;
}
