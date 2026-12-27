import "server-only";

import { pool } from "@/db";
import { adminPageSize } from "@/lib/admin-list";
import { requireAdmin } from "./auth";
import { sortPrefix } from "./list-order";

export type CustomerRow = {
  id: string;
  name: string;
  email: string;
  verified: boolean;
  joined: Date;
  methods: string[];
  paid_orders: number;
  spent: string;
  phone: string | null;
  location: string | null;
  recent: { id: string; reference: string; status: string; total: number; placed: string }[] | null;
};

export async function listCustomers(search: string, method: string, verification: string, page: number, pageSize = adminPageSize, sort?: unknown) {
  await requireAdmin();
  const order = sortPrefix({
    customer: "lower(name)", joined: "joined", methods: "methods", verified: "verified",
    paid_orders: "paid_orders", spent: "spent",
  }, sort) || "joined DESC, ";
  // Storefront registrations predate checkout. Only link orders by the immutable account ID.
  const { rows } = await pool.query<CustomerRow & { matches: number }>(
    `WITH directory AS (
       SELECT u.id, u.name, u.email, u."emailVerified" AS verified, u."createdAt" AS joined,
              c.id AS customer_id, latest.customer_phone AS phone,
              concat_ws(', ',latest.shipping_address->>'city',latest.shipping_address->>'state') AS location,
              ARRAY(SELECT DISTINCT a."providerId" FROM neon_auth.account a
                    WHERE a."userId"=u.id ORDER BY 1) AS methods
       FROM neon_auth.user u
       LEFT JOIN customers c ON c.auth_user_id=u.id
       LEFT JOIN LATERAL (
         SELECT customer_phone,shipping_address FROM orders WHERE customer_id=c.id
         ORDER BY created_at DESC,id DESC LIMIT 1
       ) latest ON true
       WHERE ($1='' OR strpos(lower(u.name),lower($1))>0 OR strpos(lower(u.email),lower($1))>0
              OR strpos(latest.customer_phone,$1)>0)
         AND ($2::boolean IS NULL OR u."emailVerified"=$2)
         AND NOT EXISTS (
           SELECT 1 FROM admins a
           WHERE a.auth_user_id = u.id OR lower(a.email) = lower(u.email)
         )
     ), selected AS (
       SELECT d.*, stats.*, count(*) OVER()::int AS matches
       FROM directory d
       CROSS JOIN LATERAL (
         SELECT count(*)::int AS paid_orders, coalesce(sum(p.amount_paise-p.refunded_amount_paise),0) AS spent
         FROM orders o JOIN payments p ON p.order_id=o.id
         WHERE o.customer_id=d.customer_id AND p.status='paid'
       ) stats
       WHERE $3='all' OR $3=ANY(methods)
       ORDER BY ${order}id ASC LIMIT $4 OFFSET $5
     )
     SELECT s.id,s.name,s.email,s.verified,s.joined,s.methods,s.phone,s.location,
            s.paid_orders,s.spent,s.matches,history.recent
     FROM selected s
     CROSS JOIN LATERAL (
       SELECT json_agg(r ORDER BY r.placed DESC,r.id DESC) AS recent FROM (
         SELECT id,reference,status,total_paise AS total,created_at AS placed FROM orders
         WHERE customer_id=s.customer_id ORDER BY created_at DESC,id DESC LIMIT 5
       ) r
     ) history
     ORDER BY ${order}id ASC`,
    [search, verification === "all" ? null : verification === "verified", method, pageSize, (page - 1) * pageSize],
  );
  return { rows, total: rows[0]?.matches ?? 0 };
}
