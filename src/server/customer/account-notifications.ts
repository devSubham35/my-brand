"use server";

import { pool } from "@/db";
import { getCustomerIdentity } from "./auth";

const active = `o.status IN ('confirmed', 'processing', 'packed', 'shipped')
  OR (o.status = 'pending_payment' AND o.reservation_expires_at > now())`;

export async function accountNotifications(seen?: "orders" | "reviews") {
  const customer = await getCustomerIdentity();
  if (!customer) return { orders: false, reviews: false };
  const params = [customer.authUserId];
  if (seen === "orders" || seen === "reviews") {
    const column = seen === "orders" ? "customer_seen_at" : "review_invite_seen_at";
    const condition = seen === "orders" ? active : "o.status = 'delivered'";
    await pool.query(
      `UPDATE orders o SET ${column} = now() FROM customers c
       WHERE c.id = o.customer_id AND c.auth_user_id = $1
         AND o.${column} IS NULL AND (${condition})`, params,
    );
  }
  const { rows } = await pool.query<{ orders: boolean; reviews: boolean }>(
    `WITH purchases AS (
       SELECT o.id, o.customer_id, o.status, o.reservation_expires_at,
              o.customer_seen_at, o.review_invite_seen_at
       FROM orders o JOIN customers c ON c.id = o.customer_id
       WHERE c.auth_user_id = $1
     )
     SELECT EXISTS (
       SELECT 1 FROM purchases o WHERE o.customer_seen_at IS NULL AND (${active})
     ) AS orders, EXISTS (
       SELECT 1 FROM purchases o JOIN order_items i ON i.order_id = o.id
       WHERE o.status = 'delivered' AND o.review_invite_seen_at IS NULL
         AND NOT EXISTS (
           SELECT 1 FROM reviews r WHERE r.customer_id = o.customer_id AND r.product_id = i.product_id
         )
     ) AS reviews`, params,
  );
  return rows[0];
}
