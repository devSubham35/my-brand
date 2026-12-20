import { redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";

import { pool } from "@/db";
import { auth } from "@/lib/auth/server";

export type AdminIdentity = {
  id: string;
  authUserId: string;
  email: string;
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

const getAdminSession = cache(() => auth.getSession());

export const getAdminIdentity = cache(async (): Promise<AdminIdentity | null> => {
  const { data: session } = await getAdminSession();
  const userId = z.uuid().safeParse(session?.user?.id);
  if (!userId.success) return null;

  return getAdminIdentityForAuthUser(userId.data);
});

export async function getAdminIdentityForAuthUser(
  authUserId: string,
): Promise<AdminIdentity | null> {
  const userId = z.uuid().safeParse(authUserId);
  if (!userId.success) return null;

  const result = await pool.query<{
    id: string;
    auth_user_id: string;
    email: string;
  }>(
    `SELECT id, auth_user_id, email
       FROM admins
      WHERE auth_user_id = $1
        AND active = true
      LIMIT 1`,
    [userId.data],
  );
  const admin = result.rows[0];
  return admin
    ? { id: admin.id, authUserId: admin.auth_user_id, email: admin.email }
    : null;
}

export const requireAdmin = cache(async (): Promise<AdminIdentity> => {
  const { data: session } = await getAdminSession();
  if (!session?.user) {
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
