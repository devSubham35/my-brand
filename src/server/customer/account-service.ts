import "server-only";

import { pool } from "@/db";
import type { ShippingAddress } from "@/db/schema";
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

export type CustomerOrderSummary = {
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
  { limit, offset = 0, past = false }: { limit: number; offset?: number; past?: boolean },
): Promise<{ orders: CustomerOrderSummary[]; total: number }> {
  await releaseExpiredReservations();
  const result = await pool.query<{
    reference: string;
    created_at: Date;
    total_paise: number;
    status: string;
    payment_status: string;
    total_count: number;
  }>(
    `SELECT o.reference, o.created_at, o.total_paise, o.status,
            p.status AS payment_status, count(*) OVER()::int AS total_count
       FROM orders o
       JOIN customers c ON c.id = o.customer_id
       JOIN payments p ON p.order_id = o.id
      WHERE c.auth_user_id = $1
        AND (NOT $4::boolean OR o.status IN ('delivered', 'cancelled', 'expired'))
      ORDER BY o.created_at DESC, o.id DESC
      LIMIT $2 OFFSET $3`,
    [authUserId, Math.min(Math.max(limit, 1), 100), offset, past],
  );
  const orders = result.rows.map((row) => ({
    reference: row.reference,
    createdAt: row.created_at,
    totalPaise: row.total_paise,
    status: row.status,
    paymentStatus: row.payment_status,
  }));
  return { orders, total: result.rows[0]?.total_count ?? 0 };
}

export async function getCustomerOrder(
  authUserId: string,
  reference: string,
): Promise<CustomerOrderDetail | undefined> {
  await releaseExpiredReservations();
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
    customer_name: string;
    customer_email: string;
    customer_phone: string;
    shipping_address: ShippingAddress;
  }>(
    `SELECT o.id, o.reference, o.created_at, o.updated_at, o.total_paise,
            o.subtotal_paise, o.shipping_paise, o.status,
            p.status AS payment_status, o.customer_name, o.customer_email,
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
      product_name: string;
      quantity: number;
      unit_price_paise: number;
      line_total_paise: number;
    }>(
      `SELECT product_name, quantity, unit_price_paise, line_total_paise
         FROM order_items WHERE order_id = $1 ORDER BY created_at, id`,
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
    customerName: order.customer_name,
    customerEmail: order.customer_email,
    customerPhone: order.customer_phone,
    shippingAddress: order.shipping_address,
    subtotalPaise: order.subtotal_paise,
    shippingPaise: order.shipping_paise,
    items: items.rows.map((item) => ({
      productName: item.product_name,
      quantity: item.quantity,
      unitPricePaise: item.unit_price_paise,
      lineTotalPaise: item.line_total_paise,
    })),
    timeline,
  };
}
