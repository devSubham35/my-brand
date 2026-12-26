import { redirect } from "next/navigation";
import { cache } from "react";

import { pool } from "@/db";
import { adminSessionId } from "./session";

export type AdminIdentity = {
  id: string;
  email: string;
  name?: string | null;
};

export class AdminAuthorizationError extends Error {
  constructor(
    public readonly status: 401 | 403,
    message: string,
  ) {
    super(message);
    this.name = "AdminAuthorizationError";
  }
}

export async function adminEmailOtpEnabled(): Promise<boolean> {
  const { rows } = await pool.query<{ admin_email_otp: boolean }>(
    "SELECT admin_email_otp FROM store_settings WHERE id='default'",
  );
  if (!rows[0]) {
    await pool.query("INSERT INTO store_settings (id) VALUES ('default') ON CONFLICT DO NOTHING");
    return false;
  }
  return rows[0].admin_email_otp;
}

export const getAdminIdentity = cache(async (): Promise<AdminIdentity | null> => {
  const id = await adminSessionId();
  return id ? getAdminIdentityForSession(id) : null;
});

export async function getAdminIdentityForSession(id: string): Promise<AdminIdentity | null> {
  const { rows } = await pool.query<AdminIdentity>(
    `SELECT a.id, a.email, a.name
       FROM admins a
       JOIN admin_sessions g ON g.admin_id=a.id
       JOIN store_settings cfg ON cfg.id='default' AND cfg.admin_email_otp=g.email_otp
      WHERE a.active AND a.password_hash IS NOT NULL AND g.session_id=$1 AND g.expires_at>now()`,
    [id],
  );
  return rows[0] ?? null;
}

export const requireAdmin = cache(async (): Promise<AdminIdentity> => {
  if (!await adminSessionId()) {
    throw new AdminAuthorizationError(401, "Authentication required.");
  }
  const admin = await getAdminIdentity();
  if (!admin) {
    throw new AdminAuthorizationError(403, "Administrator access required.");
  }
  return admin;
});

export async function requireAdminPage(): Promise<AdminIdentity> {
  try {
    return await requireAdmin();
  } catch {
    redirect("/admin/login");
  }
}
