import type { PoolClient } from "pg";
import { pool } from "@/db";
import type { AdminIdentity } from "@/server/admin/auth";
import { sessionSeconds } from "./session";
import { writeAudit } from "@/server/admin/service";

async function accessTransaction<T>(run: (client: PoolClient) => Promise<T>) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    // Serialize mode changes, grants and revocations, including concurrent removals.
    await client.query("SELECT id FROM store_settings WHERE id='default' FOR UPDATE");
    const result = await run(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function resetPasswordWithCode(adminId: string, codeHash: string, passwordHash: string) {
  return accessTransaction(async (client) => {
    const updated = await client.query(
      `UPDATE admins SET password_hash=$3,auth_user_id=NULL,updated_at=now()
       WHERE active AND id=$1 AND EXISTS (
         SELECT 1 FROM admin_codes WHERE admin_id=$1 AND purpose='reset' AND code_hash=$2 AND expires_at>now() FOR UPDATE
       ) RETURNING id`, [adminId, codeHash, passwordHash]);
    if (!updated.rowCount) return false;
    await client.query("DELETE FROM admin_sessions WHERE admin_id=$1", [adminId]);
    await client.query("DELETE FROM admin_codes WHERE admin_id=$1", [adminId]);
    await writeAudit(client, adminId, {
      action: "admin.password_reset", entityType: "admin", entityId: adminId,
    });
    return true;
  });
}

export async function changeAdminName(actor: AdminIdentity, name: string) {
  return accessTransaction(async (client) => {
    const result = await client.query(
      "UPDATE admins SET name=$2, updated_at=now() WHERE id=$1 AND active",
      [actor.id, name],
    );
    if (!result.rowCount) return false;
    await writeAudit(client, actor.id, {
      action: "admin.name_updated", entityType: "admin", entityId: actor.id,
    });
    return true;
  });
}

export async function changeAccess(actor: AdminIdentity, email: string, action: "invite" | "resend" | "remove", hash?: string) {
  return accessTransaction(async (client) => {
    const caller = await client.query("SELECT id FROM admins WHERE id=$1 AND active", [actor.id]);
    if (!caller.rowCount || actor.email.toLowerCase() === email) return false;
    if (action !== "remove" && !hash) return false;

    const sql = {
      invite: `INSERT INTO admins (email,active,invitation_hash,invitation_expires_at)
        VALUES ($1,false,$2,now()+interval '24 hours')
        ON CONFLICT (email) DO UPDATE SET auth_user_id=NULL,invitation_hash=$2,
          invitation_expires_at=excluded.invitation_expires_at,updated_at=now()
        WHERE NOT admins.active AND admins.invitation_hash IS NULL RETURNING id`,
      resend: `UPDATE admins SET invitation_hash=$2,invitation_expires_at=now()+interval '24 hours',updated_at=now()
        WHERE email=$1 AND NOT active AND invitation_hash IS NOT NULL RETURNING id`,
      remove: `UPDATE admins SET active=false,password_hash=NULL,invitation_hash=NULL,invitation_expires_at=NULL,updated_at=now()
        WHERE email=$1 AND (active OR invitation_hash IS NOT NULL) AND id<>$2 RETURNING id`,
    };
    const result = await client.query<{ id: string }>(sql[action], [email, action === "remove" ? actor.id : hash]);
    const target = result.rows[0];
    if (!target) return false;
    await client.query("DELETE FROM admin_sessions WHERE admin_id=$1", [target.id]);
    await client.query("DELETE FROM admin_codes WHERE admin_id=$1", [target.id]);
    await writeAudit(client, actor.id, {
      action: action === "remove" ? "admin.revoked" : action === "resend" ? "admin.invitation_resent" : "admin.invited",
      entityType: "admin", entityId: target.id, after: { email, active: false },
    });
    return true;
  });
}

export async function activateInvitation(id: string, hash: string, passwordHash: string) {
  return accessTransaction(async (client) => {
    const result = await client.query(
      `UPDATE admins SET active=true,password_hash=$3,auth_user_id=NULL,invitation_hash=NULL,invitation_expires_at=NULL,updated_at=now()
        WHERE id=$1 AND NOT active AND invitation_hash=$2 AND invitation_expires_at>now()
        RETURNING id`,
      [id, hash, passwordHash]);
    if (!result.rowCount) return false;
    await writeAudit(client, id, { action: "admin.invitation_accepted", entityType: "admin", entityId: id });
    return true;
  });
}

export async function changeAdminVerification(actor: AdminIdentity, sessionId: string, enabled: boolean) {
  return accessTransaction(async (client) => {
    // Check again under the settings lock in case another admin revoked this session.
    const { rows } = await client.query<{ email_otp: boolean }>(
      `SELECT g.email_otp FROM admin_sessions g
       JOIN admins a ON a.id=g.admin_id AND a.active
       JOIN store_settings cfg ON cfg.id='default' AND cfg.admin_email_otp=g.email_otp
       WHERE g.admin_id=$1 AND g.session_id=$2 AND g.expires_at>now()
       FOR UPDATE OF g`, [actor.id, sessionId]);
    if (!rows[0]) throw new Error("Admin session no longer active.");
    if (rows[0].email_otp === enabled) return;
    await client.query("UPDATE store_settings SET admin_email_otp=$1,updated_at=now() WHERE id='default'", [enabled]);
    await client.query("DELETE FROM admin_sessions WHERE session_id<>$1", [sessionId]);
    await client.query("UPDATE admin_sessions SET email_otp=$1 WHERE session_id=$2", [enabled, sessionId]);
    await client.query("DELETE FROM admin_codes WHERE purpose='login'");
    await writeAudit(client, actor.id, {
      action: "admin.sign_in_changed", entityType: "store_settings", entityId: "default",
      before: { emailOtp: rows[0].email_otp }, after: { emailOtp: enabled },
    });
  });
}


export async function grantAdminSession(input: {
  adminId: string; passwordHash: string; sessionId: string; otp: boolean;
  proofHash?: string; codeHash?: string;
}) {
  return accessTransaction(async (client) => {
    const { adminId, passwordHash, sessionId, otp, proofHash, codeHash } = input;
    const account = await client.query(
      `SELECT a.id FROM admins a JOIN store_settings cfg ON cfg.id='default'
       WHERE a.active AND a.id=$1 AND a.password_hash=$2 AND cfg.admin_email_otp=$3 FOR UPDATE OF a`,
      [adminId, passwordHash, otp]);
    if (!account.rowCount) return false;
    if (otp) {
      if (!proofHash || !codeHash) return false;
      const consumed = await client.query(
        `DELETE FROM admin_codes WHERE admin_id=$1 AND purpose='login' AND proof_hash=$2
         AND code_hash=$3 AND expires_at>now() RETURNING admin_id`, [adminId, proofHash, codeHash]);
      if (!consumed.rowCount) return false;
    }
    await client.query("DELETE FROM admin_sessions WHERE expires_at<=now()");
    await client.query(
      "INSERT INTO admin_sessions (session_id,admin_id,email_otp,expires_at) VALUES ($1,$2,$3,now()+$4*interval '1 second')",
      [sessionId, adminId, otp, sessionSeconds]);
    return true;
  });
}
