import { randomUUID } from "node:crypto";
import { z } from "zod";

import { pool } from "@/db";
import type { AdminIdentity } from "@/server/admin/auth";
import {
  AdminServiceError,
  enforceAdminMutationRateLimit,
  hashIdempotencyKey,
  writeAudit,
} from "@/server/admin/service";
import { createRazorpayRefund } from "@/server/payments/razorpay-client";
import type { RazorpayRefund } from "@/server/payments/razorpay-client";

export const refundInputSchema = z.object({
  paymentId: z.uuid(),
  amountPaise: z.coerce.number().int().positive(),
  reason: z.string().trim().min(5).max(500),
  confirmation: z.literal("REFUND"),
  idempotencyKey: z.uuid(),
});

export async function initiateRefund(
  admin: AdminIdentity,
  input: z.infer<typeof refundInputSchema>,
  createProviderRefund: (
    paymentId: string,
    amount: number,
    receipt: string,
    notes: Record<string, string>,
  ) => Promise<RazorpayRefund> = createRazorpayRefund,
): Promise<string> {
  await enforceAdminMutationRateLimit(admin.id, "refund", 10);
  const keyHash = hashIdempotencyKey(input.idempotencyKey);
  const client = await pool.connect();
  let refundId: string;
  let providerPaymentId: string;
  try {
    await client.query("BEGIN");
    const existing = await client.query<{ id: string }>(
      "SELECT id FROM refunds WHERE idempotency_key_hash=$1 LIMIT 1",
      [keyHash],
    );
    if (existing.rows[0]) {
      await client.query("COMMIT");
      return existing.rows[0].id;
    }
    const payment = await client.query<{
      id: string; status: string; razorpay_payment_id: string | null;
      amount_paise: number; refunded_amount_paise: number;
    }>(
      `SELECT p.id,p.status::text,p.razorpay_payment_id,p.amount_paise,p.refunded_amount_paise
         FROM payments p WHERE p.id=$1 FOR UPDATE`,
      [input.paymentId],
    );
    const row = payment.rows[0];
    if (!row?.razorpay_payment_id || !["paid", "refunded"].includes(row.status)) {
      throw new AdminServiceError("payment_not_refundable", "Only captured Razorpay payments can be refunded.", 409);
    }
    const pending = await client.query<{ amount: number }>(
      `SELECT COALESCE(sum(amount_paise),0)::int AS amount FROM refunds
        WHERE payment_id=$1 AND status='pending'`,
      [row.id],
    );
    const remaining = row.amount_paise - row.refunded_amount_paise - (pending.rows[0]?.amount ?? 0);
    if (input.amountPaise > remaining) {
      throw new AdminServiceError("refund_exceeds_balance", "Refund exceeds the remaining refundable balance.", 409);
    }
    const inserted = await client.query<{ id: string }>(
      `INSERT INTO refunds
        (payment_id,admin_id,idempotency_key_hash,amount_paise,reason,status,provider_status,created_at,updated_at)
       VALUES ($1,$2,$3,$4,$5,'pending','creating',now(),now()) RETURNING id`,
      [row.id, admin.id, keyHash, input.amountPaise, input.reason],
    );
    refundId = inserted.rows[0]?.id ?? randomUUID();
    providerPaymentId = row.razorpay_payment_id;
    await writeAudit(client, admin.id, {
      action: "refund.initiated",
      entityType: "refund",
      entityId: refundId,
      after: { paymentId: row.id, amountPaise: input.amountPaise, reason: input.reason },
    });
    await client.query("COMMIT");
  } catch (error: unknown) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  try {
    const provider = await createProviderRefund(
      providerPaymentId,
      input.amountPaise,
      `refund-${refundId}`.slice(0, 40),
      { application_refund_id: refundId, reason: input.reason.slice(0, 200) },
    );
    if (
      provider.payment_id !== providerPaymentId ||
      provider.amount !== input.amountPaise ||
      provider.currency !== "INR"
    ) {
      throw new AdminServiceError(
        "refund_provider_mismatch",
        "Razorpay returned mismatched refund details.",
        502,
      );
    }
    await pool.query(
      `UPDATE refunds SET razorpay_refund_id=$1,status=CASE WHEN $2::text='failed' THEN 'failed'::refund_status ELSE status END,provider_status=$2::text,
              failed_at=CASE WHEN $2::text='failed' THEN now() ELSE failed_at END,updated_at=now()
        WHERE id=$3 AND status='pending' AND razorpay_refund_id IS NULL`,
      [provider.id, provider.status, refundId],
    );
    return refundId;
  } catch (error: unknown) {
    await pool.query(
      `UPDATE refunds SET provider_status='awaiting_reconciliation',updated_at=now()
        WHERE id=$1 AND status='pending' AND razorpay_refund_id IS NULL`,
      [refundId],
    );
    if (error instanceof AdminServiceError) throw error;
    throw new AdminServiceError("refund_provider_failed", "Refund outcome is unconfirmed. The amount remains reserved pending reconciliation.", 502);
  }
}
