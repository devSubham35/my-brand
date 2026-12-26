import { createHmac, randomInt } from "node:crypto";
import { pool } from "@/db";
import { getServerEnvironment } from "@/lib/env/server";
import { adminMailer } from "./mail";
import { adminCodeEmail } from "./code-email";
import { readProof, secret, setProof } from "./session";

type Purpose = "login" | "reset";
type Account = { id: string; email: string; password_hash: string | null };

export async function activeAdmin(email: string) {
  const { rows } = await pool.query<Account>(
    "SELECT id,email,password_hash FROM admins WHERE active AND lower(email)=$1", [email]);
  return rows[0];
}

export function codeDigest(id: string, purpose: Purpose, code: string) {
  return createHmac("sha256", getServerEnvironment().NEON_AUTH_COOKIE_SECRET)
    .update(["admin-code", purpose, id, code].join(":")).digest("hex");
}

export async function issueAdminCode(account: Account, purpose: Purpose, resend = false) {
  const login = purpose === "login";
  const proof = login ? secret() : null;
  const previous = resend ? await readProof() : null;
  if (resend && !previous) return null;
  const code = randomInt(1000000).toString().padStart(6, "0");
  const hash = codeDigest(account.id, purpose, code);
  const client = await pool.connect();
  let seconds = 120;
  let send = false;
  try {
    await client.query("BEGIN");
    // Serialize issuance with password changes and revocation. Never hold a lock during SMTP.
    const active = await client.query(
      `SELECT id FROM admins WHERE id=$1 AND active AND password_hash IS NOT DISTINCT FROM $2
       AND (NOT $3 OR EXISTS (SELECT 1 FROM store_settings WHERE id='default' AND admin_email_otp)) FOR UPDATE`,
      [account.id, account.password_hash, login]);
    const { rows } = await client.query<{ proof_hash: string; seconds: number }>(
      `SELECT proof_hash,ceil(extract(epoch FROM resend_at-now()))::int AS seconds
       FROM admin_codes WHERE admin_id=$1 AND purpose=$2 AND expires_at>now() FOR UPDATE`,
      [account.id, purpose]);
    if (!active.rowCount || (resend && rows[0]?.proof_hash !== previous)) {
      await client.query("ROLLBACK");
      return null;
    }
    if (rows[0]?.seconds > 0) {
      seconds = rows[0].seconds;
      if (login) await client.query("UPDATE admin_codes SET proof_hash=$2 WHERE admin_id=$1 AND purpose='login'",
        [account.id, proof?.hash]);
    } else {
      await client.query(
        `INSERT INTO admin_codes (admin_id,purpose,code_hash,proof_hash,expires_at,resend_at)
         VALUES ($1,$2,$3,$4,now()+interval '10 minutes',now()+interval '2 minutes')
         ON CONFLICT (admin_id,purpose) DO UPDATE SET code_hash=excluded.code_hash,
           proof_hash=excluded.proof_hash,expires_at=excluded.expires_at,resend_at=excluded.resend_at`,
        [account.id, purpose, hash, proof?.hash ?? null]);
      send = true;
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
  if (send) {
    try {
      const mailer = adminMailer();
      if (!mailer) throw new Error("Admin email is unavailable.");
      await mailer.transport.sendMail({
        from: mailer.from, to: account.email,
        ...await adminCodeEmail(purpose, code),
      });
    } catch (error) {
      const reason = error instanceof Error && "code" in error ? error.code : "unavailable";
      console.error("Admin code delivery failed", { purpose, reason });
      await pool.query("DELETE FROM admin_codes WHERE admin_id=$1 AND purpose=$2 AND code_hash=$3",
        [account.id, purpose, hash]);
      throw error;
    }
  }
  if (proof) await setProof(proof.value);
  return seconds;
}
