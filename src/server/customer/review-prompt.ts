"use server";

import { pool } from "@/db";
import { getCustomerIdentity } from "./auth";

export type ReviewItem = {
  id: string; name: string; rating: number | null; comment: string | null;
  status: "pending" | "published" | "rejected" | null; reason: string | null;
  reviewId: string | null; photoCount: number;
};

export async function markReviewPrompted(reference: string) {
  const customer = await getCustomerIdentity();
  if (!customer || typeof reference !== "string" || !reference || reference.length > 120) return;
  await pool.query(
    `UPDATE orders o SET review_prompted_at = now() FROM customers c
     WHERE o.customer_id = c.id AND c.auth_user_id = $1 AND o.reference = $2
       AND o.status = 'delivered' AND o.review_prompted_at IS NULL`,
    [customer.authUserId, reference],
  );
}

export async function openOrderReview(): Promise<ReviewItem[]> {
  const customer = await getCustomerIdentity();
  if (!customer) return [];
  // Claim the automatic invitation once per delivery, including across devices.
  const { rows } = await pool.query<ReviewItem>(
    `WITH candidate AS (
       SELECT o.id FROM orders o JOIN customers c ON c.id = o.customer_id
       WHERE c.auth_user_id = $1 AND o.status = 'delivered'
         AND o.review_prompted_at IS NULL AND EXISTS (
           SELECT 1 FROM order_items i WHERE i.order_id = o.id AND NOT EXISTS (
             SELECT 1 FROM reviews r WHERE r.customer_id = o.customer_id AND r.product_id = i.product_id
           )
         )
       ORDER BY o.updated_at DESC, o.id LIMIT 1
     ), picked AS (
       UPDATE orders o SET review_prompted_at = coalesce(o.review_prompted_at, now())
       FROM candidate WHERE o.id = candidate.id AND o.status = 'delivered'
         AND o.review_prompted_at IS NULL
       RETURNING o.id, o.customer_id
     )
     SELECT DISTINCT ON (i.product_id) i.id, i.product_name AS name, r.rating, r.comment, r.status,
       r.rejection_reason AS reason, r.id AS "reviewId", coalesce(cardinality(r.photos), 0) AS "photoCount"
     FROM picked JOIN order_items i ON i.order_id = picked.id
     LEFT JOIN reviews r ON r.customer_id = picked.customer_id AND r.product_id = i.product_id
     WHERE r.id IS NULL ORDER BY i.product_id, i.id`,
    [customer.authUserId],
  );
  return rows;
}
