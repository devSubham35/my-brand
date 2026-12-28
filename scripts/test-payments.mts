import assert from "node:assert/strict";
import { createHash, randomBytes, randomUUID } from "node:crypto";

import { config } from "dotenv";
import pg from "pg";

import { withVerifiedPostgresSsl } from "../src/lib/postgres-url";

config({ path: ".env.local" });

const rawDatabaseUrl = process.env.DATABASE_URL;
if (!rawDatabaseUrl) throw new Error("DATABASE_URL is required");
const databaseUrl = withVerifiedPostgresSsl(rawDatabaseUrl);

const TEST_KEY_ID = "rzp_test_phase4_key";
const TEST_KEY_SECRET = "phase4_test_key_secret_only";
const TEST_WEBHOOK_SECRET = "phase4_test_webhook_secret_only";
process.env.RAZORPAY_KEY_ID = TEST_KEY_ID;
process.env.RAZORPAY_KEY_SECRET = TEST_KEY_SECRET;
process.env.RAZORPAY_WEBHOOK_SECRET = TEST_WEBHOOK_SECRET;

const {
  PaymentError,
  createPaymentSignature,
  createWebhookSignature,
  initiateRazorpayPayment,
  processVerifiedRazorpayWebhook,
  secureSignatureMatches,
  verifyRazorpayPayment,
} = await import("../src/server/payments/payment-service.ts");
const { POST: webhookRoute } = await import("../src/app/api/webhooks/razorpay/route.ts");
type RazorpayGateway = import("../src/server/payments/razorpay-client.ts").RazorpayGateway;
type RazorpayOrder = import("../src/server/payments/razorpay-client.ts").RazorpayOrder;
type RazorpayPayment = import("../src/server/payments/razorpay-client.ts").RazorpayPayment;
type CreateRazorpayOrderInput = import("../src/server/payments/razorpay-client.ts").CreateRazorpayOrderInput;

const pool = new pg.Pool({ connectionString: databaseUrl, max: 4 });
const prefix = `PAYTEST-${Date.now()}`;

type Fixture = {
  productId: string;
  orderId: string;
  paymentId: string;
  reference: string;
  confirmationToken: string;
  amountPaise: number;
};

class FakeRazorpayGateway implements RazorpayGateway {
  createCount = 0;
  readonly payments = new Map<string, RazorpayPayment>();

  private readonly orders = new Map<string, RazorpayOrder>();

  async findOrderByReceipt(receipt: string) { return this.orders.get(receipt); }

  async createOrder(input: CreateRazorpayOrderInput) {
    this.createCount += 1;
    const order: RazorpayOrder = {
      id: `order_${randomUUID().replaceAll("-", "")}`,
      amount: input.amount,
      currency: "INR" as const,
      status: "created",
    };
    this.orders.set(input.receipt, order);
    return order;
  }

  async fetchPayment(paymentId: string): Promise<RazorpayPayment> {
    const payment = this.payments.get(paymentId);
    if (!payment) throw new Error(`Missing fake payment ${paymentId}`);
    return payment;
  }
}

function hash(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

async function createFixture(options?: {
  stock?: number;
  expiresAt?: Date;
  status?: "pending_payment" | "expired" | "cancelled";
}): Promise<Fixture> {
  const productId = randomUUID();
  const orderId = randomUUID();
  const paymentId = randomUUID();
  const reference = `${prefix}-${randomBytes(4).toString("hex")}`;
  const confirmationToken = randomBytes(32).toString("base64url");
  const amountPaise = 20_000;
  const expiresAt = options?.expiresAt ?? new Date(Date.now() + 10 * 60_000);
  const orderStatus = options?.status ?? "pending_payment";

  await pool.query(
    `INSERT INTO products
      (id, slug, name, description, price_paise, pack_size_grams,
       ingredients, stock_quantity, featured, active, created_at, updated_at)
     VALUES ($1, $2, 'Payment Test Product', 'Temporary payment fixture',
       $3, 70, ARRAY['makhana'], $4,
       false, true, now(), now())`,
    [productId, `${prefix.toLowerCase()}-${productId.slice(0, 8)}`, amountPaise, options?.stock ?? 5],
  );
  await pool.query(
    `INSERT INTO orders
      (id, reference, idempotency_key_hash, confirmation_token_hash,
       customer_name, customer_email, customer_phone, shipping_address,
       status, reservation_expires_at, subtotal_paise, shipping_paise,
       total_paise, created_at, updated_at)
     VALUES ($1, $2, $3, $4, 'Payment Test Customer',
       'payment-test@example.com', '9876543210', $5::jsonb, $6, $7,
       $8, 0, $8, now(), now())`,
    [
      orderId,
      reference,
      hash(randomUUID()),
      hash(confirmationToken),
      JSON.stringify({ line1: "Test Address", city: "Panaji", state: "Goa", postalCode: "403001", country: "India" }),
      orderStatus,
      expiresAt,
      amountPaise,
    ],
  );
  await pool.query(
    `INSERT INTO order_items
      (order_id, product_id, product_name, quantity, unit_price_paise,
       line_total_paise, created_at, updated_at)
     VALUES ($1, $2, 'Payment Test Product', 1, $3, $3, now(), now())`,
    [orderId, productId, amountPaise],
  );
  await pool.query(
    `INSERT INTO inventory_reservations
      (order_id, product_id, quantity, expires_at, created_at, updated_at)
     VALUES ($1, $2, 1, $3, now(), now())`,
    [orderId, productId, expiresAt],
  );
  await pool.query(
    `INSERT INTO payments
      (id, order_id, status, currency, amount_paise, created_at, updated_at)
     VALUES ($1, $2, 'pending', 'INR', $3, now(), now())`,
    [paymentId, orderId, amountPaise],
  );
  return { productId, orderId, paymentId, reference, confirmationToken, amountPaise };
}

async function initialize(fixture: Fixture, gateway: FakeRazorpayGateway) {
  return initiateRazorpayPayment(
    fixture.reference,
    fixture.confirmationToken,
    gateway,
    TEST_KEY_ID,
  );
}

function capturedPayment(
  paymentId: string,
  orderId: string,
  amount: number,
): RazorpayPayment {
  return {
    id: paymentId,
    order_id: orderId,
    amount,
    currency: "INR",
    status: "captured",
    captured: true,
    amount_refunded: 0,
  };
}

async function sendWebhook(eventId: string, payload: unknown, validSignature = true) {
  const rawBody = JSON.stringify(payload);
  const signature = validSignature
    ? createWebhookSignature(rawBody, TEST_WEBHOOK_SECRET)
    : "0".repeat(64);
  return webhookRoute(
    new Request("http://localhost/api/webhooks/razorpay", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "x-razorpay-event-id": eventId,
        "x-razorpay-signature": signature,
      },
      body: rawBody,
    }),
  );
}

function paymentWebhook(event: "payment.captured" | "payment.failed", payment: {
  id: string;
  orderId: string;
  amount: number;
}) {
  return {
    event,
    payload: {
      payment: {
        entity: {
          id: payment.id,
          order_id: payment.orderId,
          amount: payment.amount,
          currency: "INR",
          status: event === "payment.captured" ? "captured" : "failed",
          captured: event === "payment.captured",
          amount_refunded: 0,
        },
      },
    },
  };
}

async function paymentState(fixture: Fixture) {
  const result = await pool.query<{
    order_status: string;
    payment_status: string;
    stock_quantity: number;
    consumed: boolean;
    requires_review: boolean;
    review_reason: string | null;
    refunded_amount_paise: number;
    provider_status: string | null;
  }>(
    `SELECT o.status AS order_status, p.status AS payment_status,
            pr.stock_quantity, (r.consumed_at IS NOT NULL) AS consumed,
            p.requires_review, p.review_reason, p.refunded_amount_paise,
            p.provider_status
       FROM orders o JOIN payments p ON p.order_id = o.id
       JOIN inventory_reservations r ON r.order_id = o.id
       JOIN products pr ON pr.id = r.product_id
      WHERE o.id = $1`,
    [fixture.orderId],
  );
  const state = result.rows[0];
  assert.ok(state);
  return state;
}

async function cleanup() {
  const orders = await pool.query<{ id: string }>(
    "SELECT id FROM orders WHERE reference LIKE $1",
    [`${prefix}%`],
  );
  const orderIds = orders.rows.map(({ id }) => id);
  if (orderIds.length > 0) {
    await pool.query("DELETE FROM payments WHERE order_id = ANY($1::uuid[])", [orderIds]);
    await pool.query("DELETE FROM inventory_reservations WHERE order_id = ANY($1::uuid[])", [orderIds]);
    await pool.query("DELETE FROM order_items WHERE order_id = ANY($1::uuid[])", [orderIds]);
    await pool.query("DELETE FROM orders WHERE id = ANY($1::uuid[])", [orderIds]);
  }
  await pool.query("DELETE FROM products WHERE slug LIKE $1", [`${prefix.toLowerCase()}%`]);
  await pool.query(
    "DELETE FROM razorpay_webhook_events WHERE event_id LIKE $1",
    [`${prefix}%`],
  );
}

async function run() {
  await cleanup();
  const results: string[] = [];

  const accessFixture = await createFixture();
  const accessGateway = new FakeRazorpayGateway();
  await assert.rejects(
    initiateRazorpayPayment(
      `${prefix}-missing-order`,
      accessFixture.confirmationToken,
      accessGateway,
      TEST_KEY_ID,
    ),
    (error: unknown) => error instanceof PaymentError && error.code === "order_not_found",
  );
  results.push("invalid order reference rejected: PASS");
  await assert.rejects(
    initiateRazorpayPayment(
      accessFixture.reference,
      randomBytes(32).toString("base64url"),
      accessGateway,
      TEST_KEY_ID,
    ),
    (error: unknown) => error instanceof PaymentError && error.code === "order_not_found",
  );
  assert.equal(accessGateway.createCount, 0);
  results.push("unauthorized payment initiation rejected: PASS");

  const success = await createFixture();
  const successGateway = new FakeRazorpayGateway();
  const successInit = await initialize(success, successGateway);
  const repeatedInit = await initialize(success, successGateway);
  assert.equal(repeatedInit.razorpayOrderId, successInit.razorpayOrderId);
  assert.equal(successGateway.createCount, 1);
  results.push("duplicate payment initiation reuses Razorpay order: PASS");
  const interrupted = await createFixture();
  const interruptedGateway = new FakeRazorpayGateway();
  const originalCreate = interruptedGateway.createOrder.bind(interruptedGateway);
  interruptedGateway.createOrder = async input => {
    // A second connection must be able to acquire both locks while the gateway is running.
    await pool.query("SELECT p.id FROM payments p JOIN orders o ON o.id=p.order_id WHERE p.id=$1 FOR UPDATE OF p,o NOWAIT", [interrupted.paymentId]);
    await assert.rejects(initialize(interrupted, interruptedGateway),
      (error: unknown) => error instanceof PaymentError && error.code === "payment_initializing");
    await originalCreate(input);
    throw new Error("Simulated response loss");
  };
  await assert.rejects(initialize(interrupted, interruptedGateway), /Simulated response loss/);
  await pool.query("UPDATE payments SET updated_at=now()-interval '2 minutes' WHERE id=$1", [interrupted.paymentId]);
  const recovered = await initialize(interrupted, interruptedGateway);
  assert.equal(recovered.razorpayOrderId, (await interruptedGateway.findOrderByReceipt(interrupted.reference))?.id);
  assert.equal(interruptedGateway.createCount, 1);
  results.push("concurrent initiation and receipt recovery without network-time database locks: PASS");

  const callbackPaymentId = `pay_${randomUUID().replaceAll("-", "")}`;
  successGateway.payments.set(
    callbackPaymentId,
    capturedPayment(callbackPaymentId, successInit.razorpayOrderId, success.amountPaise),
  );
  const callbackSignature = createPaymentSignature(
    successInit.razorpayOrderId,
    callbackPaymentId,
    TEST_KEY_SECRET,
  );
  const verified = await verifyRazorpayPayment(
    {
      orderReference: success.reference,
      confirmationToken: success.confirmationToken,
      razorpayOrderId: successInit.razorpayOrderId,
      razorpayPaymentId: callbackPaymentId,
      razorpaySignature: callbackSignature,
    },
    successGateway,
    TEST_KEY_SECRET,
  );
  assert.equal(verified.outcome, "confirmed");
  assert.deepEqual(await paymentState(success), {
    order_status: "confirmed", payment_status: "paid", stock_quantity: 4,
    consumed: true, requires_review: false, review_reason: null, refunded_amount_paise: 0,
    provider_status: "captured",
  });
  results.push("successful captured payment: PASS");

  const duplicateCallback = await verifyRazorpayPayment(
    {
      orderReference: success.reference,
      confirmationToken: success.confirmationToken,
      razorpayOrderId: successInit.razorpayOrderId,
      razorpayPaymentId: callbackPaymentId,
      razorpaySignature: callbackSignature,
    },
    successGateway,
    TEST_KEY_SECRET,
  );
  assert.equal(duplicateCallback.outcome, "already_confirmed");
  assert.equal((await paymentState(success)).stock_quantity, 4);
  results.push("duplicate payment callback: PASS");

  const incorrectOrder = await createFixture();
  const incorrectOrderGateway = new FakeRazorpayGateway();
  const incorrectOrderInit = await initialize(incorrectOrder, incorrectOrderGateway);
  const wrongProviderOrderId = `order_${randomUUID().replaceAll("-", "")}`;
  const wrongProviderPaymentId = `pay_${randomUUID().replaceAll("-", "")}`;
  await assert.rejects(
    verifyRazorpayPayment(
      {
        orderReference: incorrectOrder.reference,
        confirmationToken: incorrectOrder.confirmationToken,
        razorpayOrderId: wrongProviderOrderId,
        razorpayPaymentId: wrongProviderPaymentId,
        razorpaySignature: createPaymentSignature(
          wrongProviderOrderId,
          wrongProviderPaymentId,
          TEST_KEY_SECRET,
        ),
      },
      incorrectOrderGateway,
      TEST_KEY_SECRET,
    ),
    (error: unknown) => error instanceof PaymentError && error.code === "order_mismatch",
  );
  assert.equal(incorrectOrderInit.razorpayOrderId.startsWith("order_"), true);
  assert.equal((await paymentState(incorrectOrder)).payment_status, "pending");
  results.push("incorrect Razorpay order ID rejected: PASS");

  const invalid = await createFixture();
  const invalidGateway = new FakeRazorpayGateway();
  const invalidInit = await initialize(invalid, invalidGateway);
  const invalidPaymentId = `pay_${randomUUID().replaceAll("-", "")}`;
  invalidGateway.payments.set(invalidPaymentId, capturedPayment(invalidPaymentId, invalidInit.razorpayOrderId, invalid.amountPaise));
  await assert.rejects(
    verifyRazorpayPayment(
      {
        orderReference: invalid.reference,
        confirmationToken: invalid.confirmationToken,
        razorpayOrderId: invalidInit.razorpayOrderId,
        razorpayPaymentId: invalidPaymentId,
        razorpaySignature: "0".repeat(64),
      },
      invalidGateway,
      TEST_KEY_SECRET,
    ),
    (error: unknown) => error instanceof PaymentError && error.code === "invalid_signature",
  );
  assert.equal((await paymentState(invalid)).payment_status, "pending");
  results.push("invalid callback signature: PASS");

  const failed = await createFixture();
  const failedGateway = new FakeRazorpayGateway();
  const failedInit = await initialize(failed, failedGateway);
  const failedResponse = await sendWebhook(
    `${prefix}-failed`,
    paymentWebhook("payment.failed", {
      id: `pay_${randomUUID().replaceAll("-", "")}`,
      orderId: failedInit.razorpayOrderId,
      amount: failed.amountPaise,
    }),
  );
  assert.equal(failedResponse.status, 200);
  const failedState = await paymentState(failed);
  assert.equal(failedState.order_status, "pending_payment");
  assert.equal(failedState.payment_status, "failed");
  assert.equal(failedState.consumed, false);
  results.push("failed payment webhook: PASS");

  const invalidWebhookResponse = await sendWebhook(
    `${prefix}-invalid-signature`,
    paymentWebhook("payment.failed", {
      id: `pay_${randomUUID().replaceAll("-", "")}`,
      orderId: failedInit.razorpayOrderId,
      amount: failed.amountPaise,
    }),
    false,
  );
  assert.equal(invalidWebhookResponse.status, 400);
  results.push("invalid webhook signature/raw body: PASS");

  const duplicateWebhook = await createFixture();
  const duplicateGateway = new FakeRazorpayGateway();
  const duplicateInit = await initialize(duplicateWebhook, duplicateGateway);
  const duplicateProviderPayment = `pay_${randomUUID().replaceAll("-", "")}`;
  const duplicatePayload = paymentWebhook("payment.captured", {
    id: duplicateProviderPayment,
    orderId: duplicateInit.razorpayOrderId,
    amount: duplicateWebhook.amountPaise,
  });
  const duplicateEventId = `${prefix}-duplicate`;
  assert.equal((await sendWebhook(duplicateEventId, duplicatePayload)).status, 200);
  assert.equal((await sendWebhook(duplicateEventId, duplicatePayload)).status, 200);
  const duplicateEvents = await pool.query<{ count: number }>(
    "SELECT count(*)::int AS count FROM razorpay_webhook_events WHERE event_id = $1",
    [duplicateEventId],
  );
  assert.equal(duplicateEvents.rows[0]?.count, 1);
  assert.equal((await paymentState(duplicateWebhook)).stock_quantity, 4);
  results.push("duplicate webhook/idempotent fulfilment: PASS");

  const delayedEventId = `${prefix}-delayed`;
  assert.equal((await sendWebhook(delayedEventId, duplicatePayload)).status, 200);
  assert.equal((await paymentState(duplicateWebhook)).stock_quantity, 4);
  results.push("delayed captured webhook after confirmation: PASS");

  const mismatch = await createFixture();
  const mismatchGateway = new FakeRazorpayGateway();
  const mismatchInit = await initialize(mismatch, mismatchGateway);
  await sendWebhook(
    `${prefix}-amount-mismatch`,
    paymentWebhook("payment.captured", {
      id: `pay_${randomUUID().replaceAll("-", "")}`,
      orderId: mismatchInit.razorpayOrderId,
      amount: mismatch.amountPaise + 100,
    }),
  );
  const mismatchState = await paymentState(mismatch);
  assert.equal(mismatchState.order_status, "pending_payment");
  assert.equal(mismatchState.payment_status, "paid");
  assert.equal(mismatchState.requires_review, true);
  assert.equal(mismatchState.review_reason, "amount_mismatch");
  assert.equal(mismatchState.stock_quantity, 5);
  results.push("captured amount mismatch held for review: PASS");

  const expired = await createFixture({ expiresAt: new Date(Date.now() - 60_000) });
  const expiredGateway = new FakeRazorpayGateway();
  await assert.rejects(
    initialize(expired, expiredGateway),
    (error: unknown) => error instanceof PaymentError && error.code === "reservation_expired",
  );
  assert.equal(expiredGateway.createCount, 0);
  assert.equal((await paymentState(expired)).order_status, "expired");
  results.push("expired reservation blocks initiation: PASS");

  const late = await createFixture({
    expiresAt: new Date(Date.now() - 60_000),
    status: "expired",
  });
  const lateOrderId = `order_${randomUUID().replaceAll("-", "")}`;
  await pool.query(
    "UPDATE payments SET razorpay_order_id = $1 WHERE id = $2",
    [lateOrderId, late.paymentId],
  );
  await sendWebhook(
    `${prefix}-late-payment`,
    paymentWebhook("payment.captured", {
      id: `pay_${randomUUID().replaceAll("-", "")}`,
      orderId: lateOrderId,
      amount: late.amountPaise,
    }),
  );
  const lateState = await paymentState(late);
  assert.equal(lateState.order_status, "expired");
  assert.equal(lateState.payment_status, "paid");
  assert.equal(lateState.requires_review, true);
  assert.equal(lateState.stock_quantity, 5);
  results.push("payment after expiry held for refund review: PASS");

  const refund = await createFixture();
  const refundGateway = new FakeRazorpayGateway();
  const refundInit = await initialize(refund, refundGateway);
  const refundPaymentId = `pay_${randomUUID().replaceAll("-", "")}`;
  await sendWebhook(
    `${prefix}-refund-capture`,
    paymentWebhook("payment.captured", {
      id: refundPaymentId,
      orderId: refundInit.razorpayOrderId,
      amount: refund.amountPaise,
    }),
  );
  const refundPayload = {
    event: "refund.created",
    payload: {
      refund: {
        entity: {
          id: `rfnd_${randomUUID().replaceAll("-", "")}`,
          payment_id: refundPaymentId,
          amount: refund.amountPaise,
          status: "created",
        },
      },
    },
  };
  await sendWebhook(`${prefix}-refund-created`, refundPayload);
  assert.equal((await paymentState(refund)).provider_status, "refund_pending");
  const processedRefundPayload = {
    ...refundPayload,
    event: "refund.processed",
    payload: {
      refund: {
        entity: {
          ...refundPayload.payload.refund.entity,
          status: "processed",
        },
      },
    },
  };
  await sendWebhook(`${prefix}-refund-processed`, processedRefundPayload);
  await sendWebhook(`${prefix}-refund-replayed-with-new-event`, processedRefundPayload);
  const refundState = await paymentState(refund);
  assert.equal(refundState.payment_status, "refunded");
  assert.equal(refundState.refunded_amount_paise, refund.amountPaise);
  assert.equal(refundState.provider_status, "refunded");
  results.push("refund created/processed webhook lifecycle: PASS");

  const delayedRefund = await createFixture();
  const delayedGateway = new FakeRazorpayGateway();
  const delayedOrder = await initialize(delayedRefund, delayedGateway);
  const delayedPaymentId = `pay_${randomUUID().replaceAll("-", "")}`;
  await sendWebhook(`${prefix}-late-capture`, paymentWebhook("payment.captured", {
    id: delayedPaymentId, orderId: delayedOrder.razorpayOrderId, amount: delayedRefund.amountPaise,
  }));
  const entity = { ...refundPayload.payload.refund.entity, id: `rfnd_${randomUUID()}`, payment_id: delayedPaymentId, amount: 1000 };
  await sendWebhook(`${prefix}-late-processed`, { event: "refund.processed", payload: { refund: { entity: { ...entity, status: "processed" } } } });
  await sendWebhook(`${prefix}-late-created`, { event: "refund.created", payload: { refund: { entity } } });
  assert.equal((await paymentState(delayedRefund)).provider_status, "partially_refunded");
  results.push("late refund.created preserves processed state: PASS");

  const rollbackOwner = await createFixture();
  const rollbackOwnerPaymentId = `pay_${randomUUID().replaceAll("-", "")}`;
  await pool.query(
    "UPDATE payments SET razorpay_payment_id = $1 WHERE id = $2",
    [rollbackOwnerPaymentId, rollbackOwner.paymentId],
  );
  const rollbackTarget = await createFixture();
  const rollbackGateway = new FakeRazorpayGateway();
  const rollbackInit = await initialize(rollbackTarget, rollbackGateway);
  const rollbackPayload = paymentWebhook("payment.captured", {
    id: rollbackOwnerPaymentId,
    orderId: rollbackInit.razorpayOrderId,
    amount: rollbackTarget.amountPaise,
  });
  const rollbackEventId = `${prefix}-rollback`;
  await assert.rejects(
    processVerifiedRazorpayWebhook(
      JSON.stringify(rollbackPayload),
      rollbackEventId,
      rollbackPayload,
    ),
  );
  const rollbackEvent = await pool.query<{ count: number }>(
    "SELECT count(*)::int AS count FROM razorpay_webhook_events WHERE event_id = $1",
    [rollbackEventId],
  );
  assert.equal(rollbackEvent.rows[0]?.count, 0);
  const rollbackState = await paymentState(rollbackTarget);
  assert.equal(rollbackState.order_status, "pending_payment");
  assert.equal(rollbackState.stock_quantity, 5);
  results.push("webhook database rollback: PASS");

  const raw = JSON.stringify({ event: "payment.failed" });
  const validWebhookSignature = createWebhookSignature(raw, TEST_WEBHOOK_SECRET);
  assert.equal(secureSignatureMatches(validWebhookSignature, validWebhookSignature), true);
  assert.equal(secureSignatureMatches(validWebhookSignature, "0".repeat(64)), false);
  results.push("constant-time signature comparison: PASS");

  console.log(results.join("\n"));
}

try {
  await run();
} finally {
  await cleanup();
  await pool.end();
}
