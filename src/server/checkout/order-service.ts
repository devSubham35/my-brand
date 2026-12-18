import "server-only";

import { createHash, createHmac, randomBytes } from "node:crypto";
import type { PoolClient } from "pg";

import { pool } from "@/db";
import type { CheckoutRequest } from "@/lib/checkout-contract";
import { getServerEnvironment } from "@/lib/env/server";
import { calculateShippingPaise } from "@/lib/shipping";
import type { CustomerIdentity } from "@/server/customer/auth";

const RESERVATION_MINUTES = 15;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1_000;
const RATE_LIMIT_MAX_REQUESTS = 8;

type LockedProduct = {
  id: string;
  name: string;
  price_paise: number;
  stock_quantity: number;
  active: boolean;
};

type ExistingOrder = {
  reference: string;
};

export type CreatedOrder = {
  orderReference: string;
  confirmationToken: string;
  idempotent: boolean;
};

export type OrderConfirmation = {
  reference: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: {
    line1: string;
    landmark?: string;
    city: string;
    state: string;
    postalCode: string;
    country: string;
  };
  status: string;
  paymentStatus: string;
  subtotalPaise: number;
  shippingPaise: number;
  totalPaise: number;
  createdAt: Date;
  reservationExpiresAt: Date;
  items: Array<{
    productName: string;
    quantity: number;
    unitPricePaise: number;
    lineTotalPaise: number;
  }>;
};

export class CheckoutError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "CheckoutError";
  }
}

function sha256(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function confirmationTokenFor(idempotencyKey: string, authUserId: string): string {
  return createHmac(
    "sha256",
    getServerEnvironment().NEON_AUTH_COOKIE_SECRET,
  )
    .update(`checkout-confirmation:${authUserId}:${idempotencyKey}`)
    .digest("base64url");
}

function createOrderReference(): string {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  return `BM-${date}-${randomBytes(6).toString("hex").toUpperCase()}`;
}

function isPostgresError(error: unknown): error is { code: string } {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    typeof error.code === "string"
  );
}

async function findExistingOrder(
  idempotencyKeyHash: string,
): Promise<ExistingOrder | undefined> {
  const result = await pool.query<ExistingOrder>(
    `SELECT reference
       FROM orders
      WHERE idempotency_key_hash = $1
      LIMIT 1`,
    [idempotencyKeyHash],
  );
  return result.rows[0];
}

export async function enforceCheckoutRateLimit(clientAddress: string) {
  const keyHash = createHmac(
    "sha256",
    getServerEnvironment().NEON_AUTH_COOKIE_SECRET,
  )
    .update(`checkout-rate:${clientAddress}`)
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
    [keyHash, RATE_LIMIT_WINDOW_MS],
  );

  if ((result.rows[0]?.request_count ?? RATE_LIMIT_MAX_REQUESTS + 1) > RATE_LIMIT_MAX_REQUESTS) {
    throw new CheckoutError(
      "rate_limited",
      "Too many checkout attempts. Please wait a few minutes and try again.",
      429,
    );
  }
}

async function expireReservationsInTransaction(client: PoolClient) {
  const expired = await client.query<{ id: string }>(
    `UPDATE orders
        SET status = 'expired', updated_at = now()
      WHERE status = 'pending_payment'
        AND reservation_expires_at <= now()
      RETURNING id`,
  );

  const orderIds = expired.rows.map(({ id }) => id);
  if (orderIds.length === 0) return;

  await client.query(
    `UPDATE inventory_reservations
        SET released_at = COALESCE(released_at, now()), updated_at = now()
      WHERE order_id = ANY($1::uuid[])
        AND released_at IS NULL`,
    [orderIds],
  );
  await client.query(
    `UPDATE payments
        SET status = 'failed', updated_at = now()
      WHERE order_id = ANY($1::uuid[])
        AND status = 'pending'`,
    [orderIds],
  );
}

export async function releaseExpiredReservations(): Promise<number> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const before = await client.query<{ count: number }>(
      `SELECT count(*)::int AS count
         FROM orders
        WHERE status = 'pending_payment'
          AND reservation_expires_at <= now()`,
    );
    await expireReservationsInTransaction(client);
    await client.query("COMMIT");
    return before.rows[0]?.count ?? 0;
  } catch (error: unknown) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

export async function createCheckoutOrder(
  request: CheckoutRequest,
  idempotencyKey: string,
  customer: CustomerIdentity,
): Promise<CreatedOrder> {
  const idempotencyKeyHash = sha256(`${customer.authUserId}:${idempotencyKey}`);
  const confirmationToken = confirmationTokenFor(idempotencyKey, customer.authUserId);
  const confirmationTokenHash = sha256(confirmationToken);
  const existing = await findExistingOrder(idempotencyKeyHash);
  if (existing) {
    return {
      orderReference: existing.reference,
      confirmationToken,
      idempotent: true,
    };
  }

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await expireReservationsInTransaction(client);

    const customerResult = await client.query<{ id: string }>(
      `INSERT INTO customers (auth_user_id, name, email, created_at, updated_at)
       VALUES ($1, $2, $3, now(), now())
       ON CONFLICT (auth_user_id) DO UPDATE SET
         name = EXCLUDED.name, email = EXCLUDED.email, updated_at = now()
       RETURNING id`,
      [customer.authUserId, customer.name, customer.email],
    );
    const customerId = customerResult.rows[0]?.id;
    if (!customerId) throw new Error("Customer upsert did not return an id");

    const productIds = [...request.items.map(({ productId }) => productId)].sort();
    const productsResult = await client.query<LockedProduct>(
      `SELECT id, name, price_paise, stock_quantity, active
         FROM products
        WHERE id = ANY($1::uuid[])
        ORDER BY id
        FOR UPDATE`,
      [productIds],
    );

    if (productsResult.rows.length !== productIds.length) {
      throw new CheckoutError(
        "product_unavailable",
        "One or more products are no longer available.",
        409,
      );
    }

    const reservedResult = await client.query<{
      product_id: string;
      reserved_quantity: number;
    }>(
      `SELECT r.product_id, COALESCE(sum(r.quantity), 0)::int AS reserved_quantity
         FROM inventory_reservations r
         JOIN orders o ON o.id = r.order_id
        WHERE r.product_id = ANY($1::uuid[])
          AND r.released_at IS NULL
          AND r.expires_at > now()
          AND o.status = 'pending_payment'
        GROUP BY r.product_id`,
      [productIds],
    );

    const reservedByProduct = new Map(
      reservedResult.rows.map((row) => [row.product_id, row.reserved_quantity]),
    );
    const productById = new Map(
      productsResult.rows.map((product) => [product.id, product]),
    );

    let subtotalPaise = 0;
    for (const item of request.items) {
      const product = productById.get(item.productId);
      if (!product || !product.active) {
        throw new CheckoutError(
          "product_unavailable",
          "One or more products are no longer available.",
          409,
        );
      }
      const available =
        product.stock_quantity - (reservedByProduct.get(product.id) ?? 0);
      if (item.quantity > available) {
        throw new CheckoutError(
          "insufficient_stock",
          `${product.name} has only ${Math.max(available, 0)} pack${available === 1 ? "" : "s"} available.`,
          409,
        );
      }
      subtotalPaise += product.price_paise * item.quantity;
    }

    if (!Number.isSafeInteger(subtotalPaise)) {
      throw new CheckoutError("invalid_total", "The order total is invalid.", 400);
    }

    const settingsResult = await client.query<{
      default_shipping_paise: number;
      free_shipping_threshold_paise: number;
    }>(
      `SELECT default_shipping_paise, free_shipping_threshold_paise
         FROM store_settings WHERE id = 'default'`,
    );
    const shippingSettings = settingsResult.rows[0];
    const shippingPaise = calculateShippingPaise(subtotalPaise, {
      standardShippingPaise: shippingSettings?.default_shipping_paise,
      freeShippingThresholdPaise: shippingSettings?.free_shipping_threshold_paise,
    });
    const totalPaise = subtotalPaise + shippingPaise;
    const reference = createOrderReference();
    const expiresAt = new Date(Date.now() + RESERVATION_MINUTES * 60 * 1_000);
    const orderResult = await client.query<{ id: string }>(
      `INSERT INTO orders
        (customer_id, reference, idempotency_key_hash, confirmation_token_hash,
         customer_name, customer_email, customer_phone, shipping_address,
         status, reservation_expires_at, subtotal_paise, shipping_paise,
         total_paise, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8::jsonb,
         'pending_payment', $9, $10, $11, $12, now(), now())
       RETURNING id`,
      [
        customerId,
        reference,
        idempotencyKeyHash,
        confirmationTokenHash,
        request.fullName,
        request.email,
        request.phone,
        JSON.stringify({
          line1: request.address,
          ...(request.landmark ? { landmark: request.landmark } : {}),
          city: request.city,
          state: request.state,
          postalCode: request.postalCode,
          country: "India",
        }),
        expiresAt,
        subtotalPaise,
        shippingPaise,
        totalPaise,
      ],
    );
    const orderId = orderResult.rows[0]?.id;
    if (!orderId) throw new Error("Order insert did not return an id");

    for (const item of request.items) {
      const product = productById.get(item.productId);
      if (!product) throw new Error("Locked product disappeared");
      const lineTotalPaise = product.price_paise * item.quantity;
      await client.query(
        `INSERT INTO order_items
          (order_id, product_id, product_name, quantity, unit_price_paise,
           line_total_paise, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, now(), now())`,
        [
          orderId,
          product.id,
          product.name,
          item.quantity,
          product.price_paise,
          lineTotalPaise,
        ],
      );
      await client.query(
        `INSERT INTO inventory_reservations
          (order_id, product_id, quantity, expires_at, created_at, updated_at)
         VALUES ($1, $2, $3, $4, now(), now())`,
        [orderId, product.id, item.quantity, expiresAt],
      );
    }

    await client.query(
      `INSERT INTO payments
        (order_id, status, amount_paise, created_at, updated_at)
       VALUES ($1, 'pending', $2, now(), now())`,
      [orderId, totalPaise],
    );

    await client.query("COMMIT");
    return {
      orderReference: reference,
      confirmationToken,
      idempotent: false,
    };
  } catch (error: unknown) {
    await client.query("ROLLBACK");
    if (isPostgresError(error) && error.code === "23505") {
      const duplicate = await findExistingOrder(idempotencyKeyHash);
      if (duplicate) {
        return {
          orderReference: duplicate.reference,
          confirmationToken,
          idempotent: true,
        };
      }
    }
    throw error;
  } finally {
    client.release();
  }
}

export async function getOrderConfirmation(
  reference: string,
  confirmationToken: string,
  authUserId: string,
): Promise<OrderConfirmation | undefined> {
  await releaseExpiredReservations();
  const orderResult = await pool.query<{
    id: string;
    reference: string;
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    shipping_address: OrderConfirmation["shippingAddress"];
    status: string;
    payment_status: string;
    subtotal_paise: number;
    shipping_paise: number;
    total_paise: number;
    created_at: Date;
    reservation_expires_at: Date;
  }>(
    `SELECT o.id, o.reference, o.customer_name, o.customer_email,
            o.customer_phone, o.shipping_address, o.status,
            p.status AS payment_status, o.subtotal_paise,
            o.shipping_paise, o.total_paise, o.created_at,
            o.reservation_expires_at
       FROM orders o
       JOIN customers c ON c.id = o.customer_id
       JOIN payments p ON p.order_id = o.id
      WHERE o.reference = $1
        AND o.confirmation_token_hash = $2
        AND c.auth_user_id = $3
      LIMIT 1`,
    [reference, sha256(confirmationToken), authUserId],
  );
  const order = orderResult.rows[0];
  if (!order) return undefined;

  const itemsResult = await pool.query<{
    product_name: string;
    quantity: number;
    unit_price_paise: number;
    line_total_paise: number;
  }>(
    `SELECT product_name, quantity, unit_price_paise, line_total_paise
       FROM order_items
      WHERE order_id = $1
      ORDER BY created_at, id`,
    [order.id],
  );

  return {
    reference: order.reference,
    customerName: order.customer_name,
    customerEmail: order.customer_email,
    customerPhone: order.customer_phone,
    shippingAddress: order.shipping_address,
    status: order.status,
    paymentStatus: order.payment_status,
    subtotalPaise: order.subtotal_paise,
    shippingPaise: order.shipping_paise,
    totalPaise: order.total_paise,
    createdAt: order.created_at,
    reservationExpiresAt: order.reservation_expires_at,
    items: itemsResult.rows.map((item) => ({
      productName: item.product_name,
      quantity: item.quantity,
      unitPricePaise: item.unit_price_paise,
      lineTotalPaise: item.line_total_paise,
    })),
  };
}
