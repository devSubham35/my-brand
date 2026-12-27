import "server-only";

import { pool } from "@/db";

export async function ensureRegisteredCustomer(authUserId: string) {
  await pool.query(
    `INSERT INTO public.customers (auth_user_id, name, email, created_at)
     SELECT id, name, lower(email), "createdAt" FROM neon_auth."user" WHERE id = $1
     ON CONFLICT (auth_user_id) DO NOTHING`,
    [authUserId],
  );
}
