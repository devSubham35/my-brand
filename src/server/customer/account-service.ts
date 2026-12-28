import type { ReviewItem } from "./review-prompt";
import "server-only";

import { pool } from "@/db";
import type { ShippingAddress } from "@/db/schema";
import type { PastStatus } from "@/lib/order-history";
import { releaseExpiredReservations } from "@/server/checkout/order-service";

export async function getLatestCheckout(authUserId: string) {
  const { rows: [order] } = await pool.query<{
    reference: string;
    customer_name: string;
    customer_phone: string;
    customer_email: string;
    shipping_address: ShippingAddress;
  }>(
    `SELECT o.reference, o.customer_name, o.customer_phone, o.customer_email, o.shipping_address
       FROM orders o JOIN customers c ON c.id = o.customer_id
      WHERE c.auth_user_id = $1
      ORDER BY o.created_at DESC, o.id DESC LIMIT 1`,
    [authUserId],
  );
  if (!order) return null;
  const address = order.shipping_address;
  return {
    reference: order.reference,
    details: {
      fullName: order.customer_name,
      phone: order.customer_phone,
      email: order.customer_email,
      address: address.line1,
      landmark: address.landmark ?? "",
      city: address.city,
      state: address.state,
      postalCode: address.postalCode,
    },
  };
}

export async function getCustomerReviews(authUserId: string) {
  const { rows } = await pool.query<ReviewItem & {
    reference: string;
    imageId: string | null;
    updatedAt: Date;
  }>(
    `WITH purchases AS (
       SELECT DISTINCT ON (i.product_id) i.product_id, i.id, i.product_name, o.reference, o.customer_id, o.created_at
       FROM customers c JOIN orders o ON o.customer_id = c.id
       JOIN order_items i ON i.order_id = o.id
       WHERE c.auth_user_id = $1 AND o.status = 'delivered'
       ORDER BY i.product_id, o.created_at DESC, i.id
     )
     SELECT p.id, p.product_name AS name, p.reference, r.id AS "reviewId",
            r.rating, r.comment, r.status, r.rejection_reason AS reason,
            coalesce(cardinality(r.photos), 0) AS "photoCount",
            coalesce(r.updated_at, p.created_at) AS "updatedAt",
            (SELECT id FROM product_images WHERE product_id = p.product_id
             ORDER BY is_primary DESC, position, id LIMIT 1) AS "imageId"
     FROM purchases p LEFT JOIN reviews r ON r.product_id = p.product_id AND r.customer_id = p.customer_id
     ORDER BY "updatedAt" DESC, p.id`,
    [authUserId],
  );
  return rows;
}

// Both account queries use o for the authenticated customer's order.
const reviewItemsSql = `CASE WHEN o.status = 'delivered' THEN ARRAY(
  SELECT DISTINCT ON (i.product_id) json_build_object(
    'id', i.id, 'name', i.product_name, 'rating', r.rating, 'comment', r.comment,
    'status', r.status, 'reason', r.rejection_reason, 'reviewId', r.id,
    'photoCount', coalesce(cardinality(r.photos), 0)
  )
  FROM order_items i
  LEFT JOIN reviews r ON r.customer_id = o.customer_id AND r.product_id = i.product_id
  WHERE i.order_id = o.id ORDER BY i.product_id, i.id
) ELSE ARRAY[]::json[] END AS review_items`;

export type CustomerOrderSummary = {
  reviewItems: ReviewItem[];
  reference: string;
  createdAt: Date;
  totalPaise: number;
  status: string;
  paymentStatus: string;
};

export type CustomerOrderDetail = CustomerOrderSummary & {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: ShippingAddress;
  subtotalPaise: number;
  shippingPaise: number;
  items: Array<{
    id: string;
    productName: string;
    quantity: number;
    unitPricePaise: number;
    lineTotalPaise: number;
  }>;
  timeline: Array<{ status: string; createdAt: Date }>;
};

export async function customerOwnsOrder(
  authUserId: string,
  reference: string,
): Promise<boolean> {
  const result = await pool.query<{ owned: boolean }>(
    `SELECT EXISTS (
       SELECT 1 FROM orders o
       JOIN customers c ON c.id = o.customer_id
       WHERE o.reference = $1 AND c.auth_user_id = $2
     ) AS owned`,
    [reference, authUserId],
  );
  return result.rows[0]?.owned === true;
}

export async function getCustomerOrders(
  authUserId: string,
  { limit, offset = 0, past = false, status }: { limit: number; offset?: number; past?: boolean; status?: PastStatus },
): Promise<{ orders: CustomerOrderSummary[]; total: number }> {
  await releaseExpiredReservations(authUserId);
  const result = await pool.query<{
    reference: string;
    created_at: Date;
    total_paise: number;
    status: string;
    payment_status: string;
    review_items: ReviewItem[];
    total_count: number;
  }>(
    `SELECT o.reference, o.created_at, o.total_paise, o.status,
            p.status AS payment_status, ${reviewItemsSql}, count(*) OVER()::int AS total_count
       FROM orders o
       JOIN customers c ON c.id = o.customer_id
       JOIN payments p ON p.order_id = o.id
      WHERE c.auth_user_id = $1
        AND (NOT $4::boolean OR o.status IN ('delivered', 'cancelled', 'expired'))
        AND ($5::text IS NULL OR o.status::text = $5)
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT $2 OFFSET $3`,
    [authUserId, Math.min(Math.max(limit, 1), 100), offset, past, status ?? null],
  );
  const orders = result.rows.map((row) => ({
    reference: row.reference,
    createdAt: row.created_at,
    totalPaise: row.total_paise,
    status: row.status,
    paymentStatus: row.payment_status,
    reviewItems: row.review_items,
  }));
  return { orders, total: result.rows[0]?.total_count ?? 0 };
}

export async function getCustomerOrder(
  authUserId: string,
  reference: string,
): Promise<CustomerOrderDetail | undefined> {
  await releaseExpiredReservations(authUserId, reference);
  const result = await pool.query<{
    id: string;
    reference: string;
    created_at: Date;
    updated_at: Date;
    total_paise: number;
    subtotal_paise: number;
    shipping_paise: number;
    status: string;
    payment_status: string;
    review_items: ReviewItem[];
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    shipping_address: ShippingAddress;
  }>(
    `SELECT o.id, o.reference, o.created_at, o.updated_at, o.total_paise,
            o.subtotal_paise, o.shipping_paise, o.status,
            p.status AS payment_status, ${reviewItemsSql}, o.customer_name, o.customer_email,
            o.customer_phone, o.shipping_address
       FROM orders o
       JOIN customers c ON c.id = o.customer_id
       JOIN payments p ON p.order_id = o.id
      WHERE c.auth_user_id = $1 AND o.reference = $2
      LIMIT 1`,
    [authUserId, reference],
  );
  const order = result.rows[0];
  if (!order) return undefined;
  const [items, history] = await Promise.all([
    pool.query<{
      id: string;
      product_name: string;
      quantity: number;
      unit_price_paise: number;
      line_total_paise: number;
    }>(
      `SELECT i.id, i.product_name, i.quantity, i.unit_price_paise, i.line_total_paise
         FROM order_items i
         WHERE i.order_id = $1 ORDER BY i.created_at, i.id`,
      [order.id],
    ),
    pool.query<{ new_status: string; created_at: Date }>(
      `SELECT new_status, created_at
         FROM order_status_history
        WHERE order_id = $1
        ORDER BY created_at, id`,
      [order.id],
    ),
  ]);
  const timeline = [
    { status: "pending_payment", createdAt: order.created_at },
    ...history.rows.map((entry) => ({ status: entry.new_status, createdAt: entry.created_at })),
  ];
  if (timeline.at(-1)?.status !== order.status) {
    timeline.push({ status: order.status, createdAt: order.updated_at });
  }
  return {
    reference: order.reference,
    createdAt: order.created_at,
    totalPaise: order.total_paise,
    status: order.status,
    paymentStatus: order.payment_status,
    reviewItems: order.review_items,
    customerName: order.customer_name,
    customerEmail: order.customer_email,
    customerPhone: order.customer_phone,
    shippingAddress: order.shipping_address,
    subtotalPaise: order.subtotal_paise,
    shippingPaise: order.shipping_paise,
    items: items.rows.map((item) => ({
      id: item.id,
      productName: item.product_name,
      quantity: item.quantity,
      unitPricePaise: item.unit_price_paise,
      lineTotalPaise: item.line_total_paise,
    })),
    timeline,
  };
}
