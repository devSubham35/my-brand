"use server";

import { createHash } from "node:crypto";
import { pool } from "@/db";
import { paymentInitiationRequestSchema, type PaymentInitiationRequest } from "@/lib/payment-contract";
import { requireCustomer } from "@/server/customer/auth";

export async function cancelPendingOrder(input: PaymentInitiationRequest) {
  const customer = await requireCustomer();
  const { orderReference, confirmationToken } = paymentInitiationRequestSchema.parse(input);
  // Lock the same rows as payment verification and release stock in the same statement.
  const result = await pool.query(
    `WITH eligible AS (
       SELECT o.id, p.id AS payment_id
       FROM orders o
       JOIN customers c ON c.id = o.customer_id
       JOIN payments p ON p.order_id = o.id
       WHERE o.reference = $1 AND c.auth_user_id = $2 AND o.confirmation_token_hash = $3
         AND o.status = 'pending_payment' AND o.reservation_expires_at > now()
         AND p.status IN ('pending', 'failed') AND NOT p.requires_review
       FOR UPDATE OF o, p
     ), cancelled AS (
       UPDATE orders o SET status = 'cancelled', updated_at = now()
       FROM eligible e WHERE o.id = e.id
       RETURNING o.id, e.payment_id
     ), released AS (
       UPDATE inventory_reservations SET released_at = now(), updated_at = now()
       WHERE order_id IN (SELECT id FROM cancelled)
         AND released_at IS NULL AND consumed_at IS NULL
     ), closed AS (
       UPDATE payments SET status = 'failed', failed_at = now(), updated_at = now()
       WHERE id IN (SELECT payment_id FROM cancelled) AND status = 'pending'
     )
     SELECT id FROM cancelled`,
    [orderReference, customer.authUserId, createHash("sha256").update(confirmationToken).digest("hex")],
  );
  return result.rowCount === 1;
}
