import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import type { PoolClient } from "pg";
import { z } from "zod";

import { pool } from "@/db";
import type {
  PaymentInitiationResponse,
  PaymentVerificationRequest,
  PaymentVerificationResponse,
} from "@/lib/payment-contract";
import { getServerEnvironment } from "@/lib/env/server";
import type { RazorpayGateway, RazorpayPayment } from "@/server/payments/razorpay-client";

const paymentEntitySchema = z.object({
  id: z.string().startsWith("pay_"),
  order_id: z.string().startsWith("order_").nullable(),
  amount: z.int().positive(),
  currency: z.string().length(3),
  status: z.string(),
  method: z.string().optional(),
  captured: z.boolean().optional(),
  amount_refunded: z.int().nonnegative().optional(),
  error_code: z.string().nullable().optional(),
  error_description: z.string().nullable().optional(),
});

const webhookPayloadSchema = z.discriminatedUnion("event", [
  z.object({
    event: z.enum(["refund.created", "refund.failed"]),
    payload: z.object({
      refund: z.object({
        entity: z.object({
          id: z.string().startsWith("rfnd_"),
          payment_id: z.string().startsWith("pay_"),
          amount: z.int().positive(),
          status: z.string(),
          notes: z.record(z.string(), z.unknown()).optional(),
        }),
      }),
    }),
  }),
  z.object({
    event: z.literal("payment.captured"),
    payload: z.object({ payment: z.object({ entity: paymentEntitySchema }) }),
  }),
  z.object({
    event: z.literal("payment.failed"),
    payload: z.object({ payment: z.object({ entity: paymentEntitySchema }) }),
  }),
  z.object({
    event: z.literal("refund.processed"),
    payload: z.object({
      refund: z.object({
        entity: z.object({
          id: z.string().startsWith("rfnd_"),
          payment_id: z.string().startsWith("pay_"),
          amount: z.int().positive(),
          status: z.string(),
          notes: z.record(z.string(), z.unknown()).optional(),
        }),
      }),
    }),
  }),
]);

type PaymentOrderRow = {
  payment_id: string;
  order_id: string;
  reference: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  order_status: string;
  reservation_expires_at: Date;
  total_paise: number;
  payment_status: string;
  amount_paise: number;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  provider_status: string | null;
  creation_busy: boolean;
};

export class PaymentError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "PaymentError";
  }
}

const PAYMENT_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1_000;

export async function enforcePaymentRateLimit(
  clientAddress: string,
  action: "initiate" | "verify",
  maximumRequests: number,
): Promise<void> {
  const keyHash = createHmac(
    "sha256",
    getServerEnvironment().NEON_AUTH_COOKIE_SECRET,
  )
    .update(`payment-rate:${action}:${clientAddress}`)
    .digest("hex");
  const result = await pool.query<{ request_count: number }>(
    `INSERT INTO checkout_rate_limits
       (key_hash, window_started_at, request_count, created_at, updated_at)
     VALUES ($1, now(), 1, now(), now())
     ON CONFLICT (key_hash) DO UPDATE SET
       request_count = CASE
         WHEN checkout_rate_limits.window_started_at <= now() - ($2 * interval '1 millisecond') THEN 1
         ELSE checkout_rate_limits.request_count + 1
       END,
       window_started_at = CASE
         WHEN checkout_rate_limits.window_started_at <= now() - ($2 * interval '1 millisecond') THEN now()
         ELSE checkout_rate_limits.window_started_at
       END,
       updated_at = now()
     RETURNING request_count`,
    [keyHash, PAYMENT_RATE_LIMIT_WINDOW_MS],
  );
  if ((result.rows[0]?.request_count ?? maximumRequests + 1) > maximumRequests) {
    throw new PaymentError(
      "rate_limited",
      "Too many payment attempts. Please wait a few minutes and try again.",
      429,
    );
  }
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

export function createPaymentSignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  secret: string,
): string {
  return createHmac("sha256", secret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");
}

export function createWebhookSignature(rawBody: string, secret: string): string {
  return createHmac("sha256", secret).update(rawBody).digest("hex");
}

export function secureSignatureMatches(expectedHex: string, suppliedHex: string): boolean {
  if (!/^[a-f0-9]{64}$/i.test(suppliedHex)) return false;
  const expected = Buffer.from(expectedHex, "hex");
  const supplied = Buffer.from(suppliedHex, "hex");
  return expected.length === supplied.length && timingSafeEqual(expected, supplied);
}

async function selectPaymentOrder(
  client: PoolClient,
  clause: "reference" | "razorpay_order_id",
  value: string,
  confirmationTokenHash?: string,
  lock = false,
): Promise<PaymentOrderRow | undefined> {
  const tokenPredicate = confirmationTokenHash
    ? "AND o.confirmation_token_hash = $2"
    : "";
  const lockClause = lock ? "FOR UPDATE OF o, p" : "";
  const result = await client.query<PaymentOrderRow>(
    `SELECT p.id AS payment_id, o.id AS order_id, o.reference,
            o.customer_name, o.customer_email, o.customer_phone,
            o.status AS order_status, o.reservation_expires_at,
            o.total_paise, p.status AS payment_status, p.amount_paise,
            p.razorpay_order_id, p.razorpay_payment_id, p.provider_status,
            (p.provider_status='order_creating' AND p.updated_at > now() - interval '1 minute') AS creation_busy
       FROM orders o
       JOIN payments p ON p.order_id = o.id
      WHERE ${clause === "reference" ? "o.reference" : "p.razorpay_order_id"} = $1
        ${tokenPredicate}
      LIMIT 1
      ${lockClause}`,
    confirmationTokenHash ? [value, confirmationTokenHash] : [value],
  );
  return result.rows[0];
}

async function expirePaymentOrder(client: PoolClient, row: PaymentOrderRow) {
  await client.query(
    `UPDATE orders SET status = 'expired', updated_at = now()
      WHERE id = $1 AND status = 'pending_payment'`,
    [row.order_id],
  );
  await client.query(
    `UPDATE inventory_reservations
        SET released_at = COALESCE(released_at, now()), updated_at = now()
      WHERE order_id = $1 AND released_at IS NULL`,
    [row.order_id],
  );
  await client.query(
    `UPDATE payments
        SET status = CASE WHEN status = 'pending' THEN 'failed' ELSE status END,
            provider_status = COALESCE(provider_status, 'expired'),
            failed_at = CASE WHEN status = 'pending' THEN now() ELSE failed_at END,
            updated_at = now()
      WHERE id = $1`,
    [row.payment_id],
  );
}

export async function initiateRazorpayPayment(
  orderReference: string,
  confirmationToken: string,
  gateway: RazorpayGateway,
  keyId: string,
): Promise<PaymentInitiationResponse> {
  const client = await pool.connect();
  let row: PaymentOrderRow | undefined;
  let expired = false;
  try {
    await client.query("BEGIN");
    row = await selectPaymentOrder(client, "reference", orderReference, sha256(confirmationToken), true);
    if (!row) throw new PaymentError("order_not_found", "Order not found.", 404);

    if (
      row.order_status === "pending_payment" &&
      row.reservation_expires_at.getTime() <= Date.now()
    ) {
      await expirePaymentOrder(client, row);
      expired = true;
    } else if (row.order_status !== "pending_payment") {
      throw new PaymentError(
        "order_not_payable",
        `This order cannot be paid because it is ${row.order_status}.`,
        409,
      );
    }

    if (!expired && !row.razorpay_order_id) {
      if (row.creation_busy) throw new PaymentError("payment_initializing", "Payment is being prepared. Please retry shortly.", 409);
      await client.query("UPDATE payments SET provider_status='order_creating', updated_at=now() WHERE id=$1", [row.payment_id]);
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }

  if (expired) {
    throw new PaymentError("reservation_expired", "The stock reservation has expired. No payment was started.", 409);
  }
  let razorpayOrderId = row.razorpay_order_id;
  if (!razorpayOrderId) {
    // A previous process may have stopped after Razorpay accepted the receipt.
    // Recover that order before creating another; Razorpay requires unique receipts.
    const recovered = row.provider_status === "order_creating"
      ? await gateway.findOrderByReceipt(row.reference)
      : undefined;
    const provider = recovered ?? await gateway.createOrder({
      amount: row.amount_paise, receipt: row.reference, notes: { order_reference: row.reference },
    });
    if (provider.amount !== row.amount_paise || provider.currency !== "INR") {
      throw new PaymentError("provider_order_mismatch", "Razorpay returned mismatched payment details.", 502);
    }
    const linked = await pool.query(
      `UPDATE payments p SET razorpay_order_id=$1, provider_status=$2, updated_at=now()
       FROM orders o WHERE p.id=$3 AND o.id=p.order_id AND o.status='pending_payment'
       AND o.reservation_expires_at>now() AND p.status='pending'
       AND (p.razorpay_order_id IS NULL OR p.razorpay_order_id=$1)`,
      [provider.id, provider.status, row.payment_id],
    );
    if (!linked.rowCount) throw new PaymentError("order_not_payable", "This order is no longer payable.", 409);
    razorpayOrderId = provider.id;
  }
  return {
    keyId, razorpayOrderId, orderReference: row.reference, amountPaise: row.amount_paise, currency: "INR",
    customer: { name: row.customer_name, email: row.customer_email, contact: `+91${row.customer_phone}` },
  };
}

type CapturedOutcome = PaymentVerificationResponse;

async function recordCapturedPayment(
  client: PoolClient,
  providerPayment: RazorpayPayment,
  signatureVerified: boolean,
): Promise<CapturedOutcome> {
  const row = await selectPaymentOrder(
    client,
    "razorpay_order_id",
    providerPayment.order_id,
    undefined,
    true,
  );
  if (!row) throw new PaymentError("payment_not_found", "Payment order not found.", 404);
  if (providerPayment.method) {
    await client.query("UPDATE payments SET payment_method=$1,updated_at=now() WHERE id=$2", [providerPayment.method, row.payment_id]);
  }
  if (providerPayment.status !== "captured" || providerPayment.captured === false) {
    throw new PaymentError(
      "payment_not_captured",
      "Razorpay has not captured this payment.",
      409,
    );
  }

  const mismatchReason =
    providerPayment.currency !== "INR"
      ? "currency_mismatch"
      : providerPayment.amount !== row.amount_paise
        ? "amount_mismatch"
        : undefined;

  if (row.order_status === "confirmed" && row.payment_status === "paid") {
    if (row.razorpay_payment_id && row.razorpay_payment_id !== providerPayment.id) {
      throw new PaymentError(
        "conflicting_payment",
        "A different captured payment is already recorded for this order.",
        409,
      );
    }
    return {
      outcome: "already_confirmed",
      orderStatus: row.order_status,
      paymentStatus: row.payment_status,
    };
  }

  const expired = row.reservation_expires_at.getTime() <= Date.now();
  const ineligibleStatus = ["expired", "cancelled"].includes(row.order_status);
  if (mismatchReason || expired || ineligibleStatus) {
    if (expired && row.order_status === "pending_payment") {
      await expirePaymentOrder(client, row);
    }
    const reviewReason = mismatchReason ?? "payment_after_expiry_or_cancellation";
    await client.query(
      `UPDATE payments
          SET razorpay_payment_id = $1, status = 'paid',
              provider_status = 'captured', paid_at = COALESCE(paid_at, now()),
              signature_verified_at = CASE WHEN $2 THEN COALESCE(signature_verified_at, now()) ELSE signature_verified_at END,
              requires_review = true, review_reason = $3, updated_at = now()
        WHERE id = $4`,
      [providerPayment.id, signatureVerified, reviewReason, row.payment_id],
    );
    return {
      outcome: "review_required",
      orderStatus: expired && row.order_status === "pending_payment" ? "expired" : row.order_status,
      paymentStatus: "paid",
    };
  }

  if (row.order_status !== "pending_payment") {
    throw new PaymentError(
      "order_not_confirmable",
      `A captured payment cannot confirm an order in ${row.order_status} status.`,
      409,
    );
  }

  const reservations = await client.query<{
    id: string;
    product_id: string;
    quantity: number;
    expires_at: Date;
    released_at: Date | null;
  }>(
    `SELECT id, product_id, quantity, expires_at, released_at
       FROM inventory_reservations
      WHERE order_id = $1
      ORDER BY product_id
      FOR UPDATE`,
    [row.order_id],
  );
  if (reservations.rows.length === 0) {
    await client.query(
      `UPDATE payments SET razorpay_payment_id = $1, status = 'paid',
        provider_status = 'captured', paid_at = now(), requires_review = true,
        review_reason = 'reservation_missing', updated_at = now() WHERE id = $2`,
      [providerPayment.id, row.payment_id],
    );
    return { outcome: "review_required", orderStatus: row.order_status, paymentStatus: "paid" };
  }

  const productIds = reservations.rows.map(({ product_id }) => product_id);
  const products = await client.query<{ id: string; stock_quantity: number }>(
    `SELECT id, stock_quantity FROM products
      WHERE id = ANY($1::uuid[]) ORDER BY id FOR UPDATE`,
    [productIds],
  );
  const stockByProduct = new Map(products.rows.map((item) => [item.id, item.stock_quantity]));
  const invalidReservation = reservations.rows.some(
    (reservation) =>
      reservation.released_at !== null ||
      reservation.expires_at.getTime() <= Date.now() ||
      (stockByProduct.get(reservation.product_id) ?? -1) < reservation.quantity,
  );
  if (invalidReservation || products.rows.length !== reservations.rows.length) {
    await client.query(
      `UPDATE payments SET razorpay_payment_id = $1, status = 'paid',
        provider_status = 'captured', paid_at = now(), requires_review = true,
        review_reason = 'inventory_unavailable', updated_at = now() WHERE id = $2`,
      [providerPayment.id, row.payment_id],
    );
    return { outcome: "review_required", orderStatus: row.order_status, paymentStatus: "paid" };
  }

  for (const reservation of reservations.rows) {
    await client.query(
      `UPDATE products
          SET stock_quantity = stock_quantity - $1, updated_at = now()
        WHERE id = $2 AND stock_quantity >= $1`,
      [reservation.quantity, reservation.product_id],
    );
  }
  await client.query(
    `UPDATE inventory_reservations
        SET consumed_at = now(), released_at = now(), updated_at = now()
      WHERE order_id = $1 AND released_at IS NULL`,
    [row.order_id],
  );
  await client.query(
    `UPDATE orders SET status = 'confirmed', updated_at = now()
      WHERE id = $1 AND status = 'pending_payment'`,
    [row.order_id],
  );
  await client.query(
    `UPDATE payments
        SET razorpay_payment_id = $1, status = 'paid',
            provider_status = 'captured', paid_at = COALESCE(paid_at, now()),
            signature_verified_at = CASE WHEN $2 THEN COALESCE(signature_verified_at, now()) ELSE signature_verified_at END,
            requires_review = false, review_reason = NULL, updated_at = now()
      WHERE id = $3`,
    [providerPayment.id, signatureVerified, row.payment_id],
  );
  return { outcome: "confirmed", orderStatus: "confirmed", paymentStatus: "paid" };
}

export async function verifyRazorpayPayment(
  request: PaymentVerificationRequest,
  gateway: RazorpayGateway,
  keySecret: string,
): Promise<PaymentVerificationResponse> {
  const lookupClient = await pool.connect();
  let stored: PaymentOrderRow | undefined;
  try {
    stored = await selectPaymentOrder(
      lookupClient,
      "reference",
      request.orderReference,
      sha256(request.confirmationToken),
    );
  } finally {
    lookupClient.release();
  }
  if (!stored?.razorpay_order_id) {
    throw new PaymentError("payment_not_initialized", "Payment has not been initialized.", 409);
  }
  if (request.razorpayOrderId !== stored.razorpay_order_id) {
    throw new PaymentError("order_mismatch", "Payment order does not match.", 400);
  }
  const expectedSignature = createPaymentSignature(
    stored.razorpay_order_id,
    request.razorpayPaymentId,
    keySecret,
  );
  if (!secureSignatureMatches(expectedSignature, request.razorpaySignature)) {
    throw new PaymentError("invalid_signature", "Payment signature is invalid.", 400);
  }

  const providerPayment = await gateway.fetchPayment(request.razorpayPaymentId);
  if (providerPayment.order_id !== stored.razorpay_order_id) {
    throw new PaymentError("provider_order_mismatch", "Razorpay payment order does not match.", 409);
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const outcome = await recordCapturedPayment(client, providerPayment, true);
    await client.query("COMMIT");
    return outcome;
  } catch (error: unknown) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function processVerifiedRazorpayWebhook(
  rawBody: string,
  eventId: string,
  payload: unknown,
): Promise<{ duplicate: boolean; status: string }> {
  const parsed = webhookPayloadSchema.parse(payload);
  const paymentEntity = "payment" in parsed.payload ? parsed.payload.payment.entity : undefined;
  const refundEntity = "refund" in parsed.payload ? parsed.payload.refund.entity : undefined;
  const razorpayPaymentId = paymentEntity?.id ?? refundEntity?.payment_id;
  const razorpayOrderId = paymentEntity?.order_id ?? undefined;
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const eventInsert = await client.query<{ id: string }>(
      `INSERT INTO razorpay_webhook_events
        (event_id, event_type, payload_sha256, razorpay_order_id,
         razorpay_payment_id, razorpay_refund_id, processing_status,
         created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, 'processing', now(), now())
       ON CONFLICT DO NOTHING
       RETURNING id`,
      [
        eventId,
        parsed.event,
        sha256(rawBody),
        razorpayOrderId ?? null,
        razorpayPaymentId ?? null,
        refundEntity?.id ?? null,
      ],
    );
    const storedEventId = eventInsert.rows[0]?.id;
    if (!storedEventId) {
      await client.query("COMMIT");
      return { duplicate: true, status: "duplicate" };
    }

    let processingStatus = "processed";
    let processingMessage: string = parsed.event;
    if (parsed.event === "payment.captured" && paymentEntity?.order_id) {
      const outcome = await recordCapturedPayment(
        client,
        {
          id: paymentEntity.id,
          order_id: paymentEntity.order_id,
          amount: paymentEntity.amount,
          currency: paymentEntity.currency as "INR",
          status: paymentEntity.status,
          method: paymentEntity.method,
          captured: paymentEntity.captured,
          amount_refunded: paymentEntity.amount_refunded,
        },
        false,
      );
      processingMessage = outcome.outcome;
    } else if (parsed.event === "payment.failed" && paymentEntity?.order_id) {
      const result = await client.query(
        `UPDATE payments
            SET razorpay_payment_id = CASE WHEN status = 'pending' THEN $1 ELSE razorpay_payment_id END,
                status = CASE WHEN status = 'pending' THEN 'failed' ELSE status END,
                provider_status = 'failed', payment_method=COALESCE($3,payment_method),
                failed_at = COALESCE(failed_at, now()),
                updated_at = now()
          WHERE razorpay_order_id = $2
            AND status NOT IN ('paid', 'refunded')`,
        [paymentEntity.id, paymentEntity.order_id, paymentEntity.method ?? null],
      );
      if (result.rowCount === 0) {
        processingStatus = "ignored";
        processingMessage = "payment_not_pending_or_unknown";
      }
    } else if ((parsed.event === "refund.created" || parsed.event === "refund.failed") && refundEntity) {
      // Serialize events for the same payment, even when the refund originated outside this app.
      const payment = await client.query<{ id: string }>(
        "SELECT id FROM payments WHERE razorpay_payment_id=$1 FOR UPDATE", [refundEntity.payment_id],
      );
      const terminal = await client.query(
        `SELECT 1 FROM razorpay_webhook_events WHERE razorpay_refund_id=$1 AND event_id<>$2
         AND event_type IN ('refund.processed','refund.failed') AND processing_status='processed'`,
        [refundEntity.id, eventId],
      );
      if (!payment.rowCount || terminal.rowCount) {
        processingStatus = "ignored";
        processingMessage = "unknown_payment_or_terminal_refund";
      } else {
        const failed = parsed.event === "refund.failed";
        const localId = z.uuid().safeParse(refundEntity.notes?.application_refund_id);
        await client.query(
          `UPDATE refunds SET razorpay_refund_id=$1, status=$2::refund_status, provider_status=$3,
           failed_at=CASE WHEN $2='failed' THEN now() ELSE failed_at END, updated_at=now()
           WHERE payment_id=$4 AND status='pending' AND amount_paise=$5
           AND (razorpay_refund_id=$1 OR (razorpay_refund_id IS NULL AND id=$6))`,
          [refundEntity.id, failed ? "failed" : "pending", refundEntity.status, payment.rows[0].id,
            refundEntity.amount, localId.success ? localId.data : null],
        );
        await client.query(
          "UPDATE payments SET provider_status=$1,updated_at=now() WHERE id=$2 AND status='paid'",
          [failed ? "refund_failed" : "refund_pending", payment.rows[0].id],
        );
      }
    } else if (parsed.event === "refund.processed" && refundEntity) {
      const result = await client.query(
        `UPDATE payments
            SET refunded_amount_paise = LEAST(amount_paise, refunded_amount_paise + $1),
                status = CASE WHEN refunded_amount_paise + $1 >= amount_paise THEN 'refunded' ELSE status END,
                provider_status = CASE WHEN refunded_amount_paise + $1 >= amount_paise THEN 'refunded' ELSE 'partially_refunded' END,
                refunded_at = CASE WHEN refunded_amount_paise + $1 >= amount_paise THEN COALESCE(refunded_at, now()) ELSE refunded_at END,
                requires_review = CASE WHEN refunded_amount_paise + $1 >= amount_paise THEN false ELSE requires_review END,
                review_reason = CASE WHEN refunded_amount_paise + $1 >= amount_paise THEN NULL ELSE review_reason END,
                updated_at = now()
          WHERE razorpay_payment_id = $2`,
        [refundEntity.amount, refundEntity.payment_id],
      );
      if (result.rowCount === 0) {
        processingStatus = "ignored";
        processingMessage = "payment_not_found";
      }
      const applicationRefundId = z.uuid().safeParse(refundEntity.notes?.application_refund_id);
      await client.query(
        `UPDATE refunds SET razorpay_refund_id=$1,status='processed',provider_status=$2,
                processed_at=COALESCE(processed_at,now()),updated_at=now()
          WHERE payment_id=(SELECT id FROM payments WHERE razorpay_payment_id=$4)
            AND amount_paise=$5 AND (razorpay_refund_id=$1 OR (razorpay_refund_id IS NULL AND id=$3::uuid))`,
        [
          refundEntity.id,
          refundEntity.status,
          applicationRefundId.success ? applicationRefundId.data : null,
          refundEntity.payment_id,
          refundEntity.amount,
        ],
      );
    } else {
      processingStatus = "ignored";
      processingMessage = "missing_payment_order_id";
    }

    await client.query(
      `UPDATE razorpay_webhook_events
          SET processing_status = $1, processing_message = $2,
              processed_at = now(), updated_at = now()
        WHERE id = $3`,
      [processingStatus, processingMessage, storedEventId],
    );
    await client.query("COMMIT");
    return { duplicate: false, status: processingStatus };
  } catch (error: unknown) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
