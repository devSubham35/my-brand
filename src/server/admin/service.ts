import { createHash, createHmac } from "node:crypto";
import type { PoolClient } from "pg";
import { z } from "zod";

import { sortPrefix } from "./list-order";
import { adminPageSize } from "@/lib/admin-list";
import { pool } from "@/db";
import { getServerEnvironment } from "@/lib/env/server";
import type { AdminIdentity } from "@/server/admin/auth";

export class AdminServiceError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly status: number,
  ) {
    super(message);
    this.name = "AdminServiceError";
  }
}

const optionalMoney = z.preprocess(
  (value) => value === "" || value === null ? undefined : value,
  z.coerce.number().int().nonnegative().optional(),
);

export const productInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z.string().trim().toLowerCase().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).max(120),
  sku: z.preprocess((value) => value === "" ? undefined : value, z.string().trim().max(64).optional()),
  description: z.string().trim().min(10).max(4000),
  pricePaise: z.coerce.number().int().positive(),
  compareAtPricePaise: optionalMoney,
  packSizeGrams: z.coerce.number().int().positive().max(10000),
  sampleIngredients: z.enum(["sample", "pack"]).transform(value => value === "sample").optional(),
  benefits: z.string().trim().max(2000).optional(),
  ingredients: z.string().transform((value) => value.split(",").map((item) => item.trim()).filter(Boolean)).pipe(z.array(z.string().min(1)).max(50)),
  nutrition: z.object({
    servingSizeGrams: z.coerce.number().positive(), energyKcal: z.coerce.number().nonnegative(),
    proteinGrams: z.coerce.number().nonnegative(), carbohydratesGrams: z.coerce.number().nonnegative(),
    fatGrams: z.coerce.number().nonnegative(), fiberGrams: z.coerce.number().nonnegative(),
  }).optional(),
  stockQuantity: z.coerce.number().int().nonnegative(),
  featured: z.preprocess((value) => value === "on" || value === true, z.boolean()),
  active: z.preprocess((value) => value === "on" || value === true, z.boolean()),
});

export type ProductInput = z.infer<typeof productInputSchema>;

export const inventoryAdjustmentSchema = z.object({
  productId: z.uuid(),
  quantityChange: z.coerce.number().int().refine((value) => value !== 0),
  reason: z.string().trim().min(3).max(500),
});

export const settingsInputSchema = z.object({
  storeName: z.string().trim().min(2).max(120),
  contactInformation: z.string().trim().max(1000),
  supportEmail: z.email().or(z.literal("")),
  supportPhone: z.string().trim(),
  supportHours: z.string().trim().max(200),
  supportInstructions: z.string().trim().max(1000),
  defaultShippingPaise: z.coerce.number().int().nonnegative(),
  freeShippingThresholdPaise: z.coerce.number().int().nonnegative(),
  lowStockThreshold: z.coerce.number().int().nonnegative().max(100000),
  announcement: z.string().trim().max(500),
});

type AuditInput = {
  action: string;
  entityType: string;
  entityId: string;
  before?: Record<string, unknown>;
  after?: Record<string, unknown>;
};

export async function writeAudit(
  client: PoolClient,
  adminId: string,
  input: AuditInput,
): Promise<void> {
  await client.query(
    `INSERT INTO admin_audit_logs
       (admin_id, action, entity_type, entity_id, before, after, created_at)
     VALUES ($1, $2, $3, $4, $5::jsonb, $6::jsonb, now())`,
    [
      adminId,
      input.action,
      input.entityType,
      input.entityId,
      JSON.stringify(input.before ?? null),
      JSON.stringify(input.after ?? null),
    ],
  );
}

export async function enforceAdminMutationRateLimit(
  adminId: string,
  action: string,
  maximumRequests = 30,
): Promise<void> {
  const keyHash = createHmac("sha256", getServerEnvironment().NEON_AUTH_COOKIE_SECRET)
    .update(`admin-mutation:${adminId}:${action}`)
    .digest("hex");
  const result = await pool.query<{ request_count: number }>(
    `INSERT INTO checkout_rate_limits
       (key_hash, window_started_at, request_count, created_at, updated_at)
     VALUES ($1, now(), 1, now(), now())
     ON CONFLICT (key_hash) DO UPDATE SET
       request_count = CASE
         WHEN checkout_rate_limits.window_started_at <= now() - interval '15 minutes' THEN 1
         ELSE checkout_rate_limits.request_count + 1
       END,
       window_started_at = CASE
         WHEN checkout_rate_limits.window_started_at <= now() - interval '15 minutes' THEN now()
         ELSE checkout_rate_limits.window_started_at
       END,
       updated_at = now()
     RETURNING request_count`,
    [keyHash],
  );
  if ((result.rows[0]?.request_count ?? maximumRequests + 1) > maximumRequests) {
    throw new AdminServiceError("rate_limited", "Too many admin changes. Please wait and retry.", 429);
  }
}

export async function getDashboard(rangeDays: 1 | 7 | 30 | 90 | null) {
  const [summary, revenue, products, activity] = await Promise.all([
    pool.query<{
      total_revenue: number;
      today_revenue: number;
      yesterday_revenue: number;
      day_before_revenue: number;
      total_orders: number;
      today_orders: number;
      yesterday_orders: number;
      day_before_orders: number;
      pending_payments: number;
      pending_paise: number;
      successful_payments: number;
      total_products: number;
      active_products: number;
      low_stock_products: number;
      low_stock_threshold: number;
      failed_payments: number;
      refunded_paise: number;
    }>(
      `WITH settings AS (
         SELECT COALESCE((SELECT low_stock_threshold FROM store_settings WHERE id = 'default'), 10) AS low_stock_threshold
       ), payment_totals AS (
         SELECT
           COALESCE(sum(amount_paise - refunded_amount_paise) FILTER (WHERE status IN ('paid','refunded')), 0)::int AS total_revenue,
           COALESCE(sum(amount_paise - refunded_amount_paise) FILTER (WHERE status IN ('paid','refunded') AND paid_at >= CURRENT_DATE), 0)::int AS today_revenue,
           COALESCE(sum(amount_paise - refunded_amount_paise) FILTER (WHERE status IN ('paid','refunded') AND paid_at >= CURRENT_DATE - 1 AND paid_at < CURRENT_DATE), 0)::int AS yesterday_revenue,
           COALESCE(sum(amount_paise - refunded_amount_paise) FILTER (WHERE status IN ('paid','refunded') AND paid_at >= CURRENT_DATE - 2 AND paid_at < CURRENT_DATE - 1), 0)::int AS day_before_revenue,
           count(*) FILTER (WHERE status = 'pending')::int AS pending_payments,
           COALESCE(sum(amount_paise) FILTER (WHERE status = 'pending'), 0)::int AS pending_paise,
           count(*) FILTER (WHERE status IN ('paid','refunded'))::int AS successful_payments,
           count(*) FILTER (WHERE status = 'failed')::int AS failed_payments,
           COALESCE(sum(refunded_amount_paise), 0)::int AS refunded_paise
         FROM payments
       ), order_totals AS (
         SELECT count(*)::int AS total_orders,
                count(*) FILTER (WHERE created_at >= CURRENT_DATE)::int AS today_orders,
                count(*) FILTER (WHERE created_at >= CURRENT_DATE - 1 AND created_at < CURRENT_DATE)::int AS yesterday_orders,
                count(*) FILTER (WHERE created_at >= CURRENT_DATE - 2 AND created_at < CURRENT_DATE - 1)::int AS day_before_orders
         FROM orders
       ), product_totals AS (
         SELECT count(*)::int AS total_products,
                count(*) FILTER (WHERE active)::int AS active_products,
                count(*) FILTER (WHERE active AND stock_quantity <= settings.low_stock_threshold)::int AS low_stock_products
         FROM products CROSS JOIN settings
       )
       SELECT * FROM payment_totals CROSS JOIN order_totals CROSS JOIN product_totals CROSS JOIN settings`,
    ),
    pool.query<{ day: string; revenue_paise: number; order_count: number }>(
      `WITH bounds AS (
         SELECT CASE WHEN $1::int IS NULL THEN COALESCE((SELECT min(created_at)::date FROM orders), CURRENT_DATE)
                     ELSE CURRENT_DATE - ($1::int - 1) END AS first_day
       ), daily AS (
         SELECT o.created_at::date AS day, count(*)::int AS order_count,
                sum(p.amount_paise - p.refunded_amount_paise) FILTER (WHERE p.status IN ('paid','refunded')) AS revenue_paise
         FROM orders o LEFT JOIN payments p ON p.order_id=o.id
         WHERE o.created_at >= (SELECT first_day FROM bounds) AND o.created_at < CURRENT_DATE + 1
         GROUP BY o.created_at::date
       )
       SELECT to_char(days.day, 'YYYY-MM-DD') AS day, COALESCE(daily.revenue_paise, 0)::int AS revenue_paise,
              COALESCE(daily.order_count, 0) AS order_count
       FROM bounds CROSS JOIN LATERAL generate_series(bounds.first_day, CURRENT_DATE, interval '1 day') days(day)
       LEFT JOIN daily ON daily.day=days.day::date ORDER BY days.day`,
      [rangeDays],
    ),
    pool.query<{
      id: string; name: string; units: number; revenue_paise: number;
      stock_quantity: number; active: boolean; low_stock: boolean;
    }>(
      `WITH sales AS (
         SELECT oi.product_id, sum(oi.quantity)::int AS units, sum(oi.line_total_paise)::int AS revenue_paise
         FROM order_items oi
         WHERE EXISTS (
           SELECT 1 FROM payments pay
           WHERE pay.order_id = oi.order_id AND pay.status IN ('paid','refunded')
             AND ($1::int IS NULL OR pay.paid_at >= CURRENT_DATE - ($1::int - 1))
         )
         GROUP BY oi.product_id
       ), settings AS (
         SELECT COALESCE((SELECT low_stock_threshold FROM store_settings WHERE id = 'default'), 10) AS threshold
       )
       SELECT p.id, p.name, p.active, p.stock_quantity,
              p.active AND p.stock_quantity <= settings.threshold AS low_stock,
              COALESCE(s.units, 0) AS units, COALESCE(s.revenue_paise, 0) AS revenue_paise
       FROM products p CROSS JOIN settings
       LEFT JOIN sales s ON s.product_id = p.id
       ORDER BY low_stock DESC,
                CASE WHEN p.active AND p.stock_quantity <= settings.threshold THEN p.stock_quantity END,
                units DESC, revenue_paise DESC, p.name, p.id`,
      [rangeDays],
    ),
    pool.query<{
      kind: "order" | "payment" | "refund"; id: string; title: string; detail: string; happened_at: Date;
      customer_name: string; amount_paise: number; products: string | null;
    }>(
      `WITH recent AS (
         SELECT * FROM (
           SELECT 'order' AS kind, id, id AS order_id, reference AS title, status::text AS detail,
                  total_paise AS amount_paise, created_at AS happened_at FROM orders
           UNION ALL
           SELECT 'payment', id, order_id, razorpay_payment_id, status::text, amount_paise,
                  COALESCE(CASE WHEN status IN ('paid','refunded') THEN paid_at WHEN status = 'failed' THEN failed_at END, updated_at)
           FROM payments
           UNION ALL
           SELECT 'refund', r.id, p.order_id, COALESCE(r.razorpay_refund_id, r.id::text), r.status::text,
                  r.amount_paise, COALESCE(r.processed_at, r.failed_at, r.updated_at)
           FROM refunds r JOIN payments p ON p.id = r.payment_id
         ) events ORDER BY happened_at DESC, kind, id LIMIT 10
       )
       SELECT e.kind, e.id, COALESCE(e.title, o.reference) AS title, e.detail, e.happened_at,
              o.customer_name, e.amount_paise,
              CASE WHEN e.kind = 'order' THEN (
                SELECT string_agg(oi.quantity::text || ' × ' || oi.product_name, ', ' ORDER BY oi.product_name, oi.id)
                FROM order_items oi WHERE oi.order_id = e.order_id
              ) END AS products
       FROM recent e JOIN orders o ON o.id = e.order_id
       ORDER BY e.happened_at DESC, e.kind, e.id`,
    ),
  ]);
  return {
    summary: summary.rows[0],
    revenue: revenue.rows,
    productSales: products.rows,
    activity: activity.rows,
  };
}

export async function listAdminProducts(search = "", status = "all", page = 1, sort?: unknown, pageSize = adminPageSize) {
  const order = sortPrefix({
    product: "name", price: "price_paise", physical: "stock_quantity", reserved: "reserved_quantity",
    available: "stock_quantity - reserved_quantity", stockStatus: "stock_quantity - reserved_quantity", status: "active",
  }, sort);
  const normalized = `%${search.trim()}%`;
  return (await pool.query<{
    total_count: number; id: string; name: string; slug: string; sku: string | null; image_id: string | null;
    price_paise: number; compare_at_price_paise: number | null; stock_quantity: number;
    active: boolean; featured: boolean; reserved_quantity: number; updated_at: Date;
  }>(
    `WITH catalogue AS (
      SELECT p.id, p.name, p.slug, p.sku, p.price_paise,
            p.compare_at_price_paise, p.stock_quantity, p.active, p.featured,
            (
              SELECT i.id FROM product_images i
               WHERE i.product_id = p.id
               ORDER BY i.is_primary DESC, i.position, i.id
               LIMIT 1
            ) AS image_id,
            COALESCE(sum(r.quantity) FILTER (
              WHERE r.released_at IS NULL AND r.consumed_at IS NULL AND r.expires_at > now()
            ), 0)::int AS reserved_quantity,
            p.updated_at
       FROM products p
       LEFT JOIN inventory_reservations r ON r.product_id = p.id
      WHERE ($1 = '%%' OR p.name ILIKE $1 OR p.slug ILIKE $1 OR COALESCE(p.sku, '') ILIKE $1)
      GROUP BY p.id
    )
    SELECT *, count(*) OVER()::int AS total_count FROM catalogue
      WHERE ($2 = 'all' OR ($2 = 'active' AND active) OR ($2 = 'inactive' AND NOT active)
        OR ($2 = 'in_stock' AND stock_quantity > reserved_quantity)
        OR ($2 = 'out_of_stock' AND stock_quantity <= reserved_quantity))
      ORDER BY ${order}updated_at DESC, id DESC LIMIT $3 OFFSET $4`,
    [normalized, status, pageSize, (page - 1) * pageSize],
  )).rows;
}

export async function getAdminProduct(id: string) {
  const result = await pool.query<{
    id: string; name: string; slug: string; sku: string | null; description: string;
    price_paise: number; compare_at_price_paise: number | null;
    pack_size_grams: number; benefits: string; sample_ingredients: boolean; ingredients: string[]; stock_quantity: number;
    featured: boolean; active: boolean;
    nutrition: { servingSizeGrams:number; energyKcal:number; proteinGrams:number; carbohydratesGrams:number; fatGrams:number; fiberGrams:number } | null;
  }>("SELECT * FROM products WHERE id = $1 LIMIT 1", [id]);
  return result.rows[0] ?? null;
}

export async function saveProduct(
  admin: AdminIdentity,
  input: ProductInput,
  productId?: string,
  onCreate?: (client: PoolClient, id: string) => Promise<void>,
): Promise<string> {
  if (input.compareAtPricePaise !== undefined && input.compareAtPricePaise < input.pricePaise) {
    throw new AdminServiceError("invalid_compare_price", "Compare-at price cannot be below the selling price.", 400);
  }
  await enforceAdminMutationRateLimit(admin.id, "product");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    if (productId) {
      const existing = await client.query<Record<string, unknown>>(
        `SELECT id, name, slug, sku, description, price_paise,
                compare_at_price_paise, pack_size_grams, ingredients, benefits, sample_ingredients, nutrition,
                stock_quantity, featured, active
           FROM products WHERE id = $1 FOR UPDATE`,
        [productId],
      );
      if (!existing.rows[0]) throw new AdminServiceError("product_not_found", "Product not found.", 404);
      await client.query(
        `UPDATE products SET name=$1, slug=$2, sku=$3, description=$4,
                price_paise=$5, compare_at_price_paise=$6,
                pack_size_grams=$7, ingredients=$8, nutrition=$9::jsonb, featured=$10, active=$11,
                benefits=coalesce($13, benefits), sample_ingredients=coalesce($14, sample_ingredients), updated_at=now() WHERE id=$12`,
        [input.name, input.slug, input.sku ?? null, input.description,
          input.pricePaise, input.compareAtPricePaise ?? null, input.packSizeGrams,
          input.ingredients, JSON.stringify(input.nutrition ?? null), input.featured, input.active, productId, input.benefits, input.sampleIngredients],
      );
      if (input.stockQuantity !== Number(existing.rows[0].stock_quantity)) {
        throw new AdminServiceError("stock_requires_adjustment", "Use Inventory to change stock so the movement is audited.", 400);
      }
      await writeAudit(client, admin.id, { action: "product.updated", entityType: "product", entityId: productId, before: existing.rows[0], after: input });
    } else {
      const inserted = await client.query<{ id: string }>(
        `INSERT INTO products
          (name, slug, sku, description, price_paise,
           compare_at_price_paise, pack_size_grams, ingredients, nutrition, stock_quantity,
           featured, active, benefits, sample_ingredients, created_at, updated_at)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb,$10,$11,$12,$13,$14,now(),now()) RETURNING id`,
        [input.name, input.slug, input.sku ?? null, input.description,
          input.pricePaise, input.compareAtPricePaise ?? null, input.packSizeGrams,
          input.ingredients, JSON.stringify(input.nutrition ?? null), input.stockQuantity, input.featured, input.active, input.benefits ?? "", input.sampleIngredients ?? false],
      );
      productId = inserted.rows[0]?.id;
      if (!productId) throw new Error("Product insert did not return an ID.");
      await writeAudit(client, admin.id, { action: "product.created", entityType: "product", entityId: productId, after: input });
      await onCreate?.(client, productId);
      if (input.stockQuantity > 0) {
        await client.query(
          `INSERT INTO inventory_movements
            (product_id, admin_id, quantity_change, previous_quantity, new_quantity, reason, created_at, updated_at)
           VALUES ($1,$2,$3,0,$3,'Initial stock',now(),now())`,
          [productId, admin.id, input.stockQuantity],
        );
      }
    }
    await client.query("COMMIT");
    return productId;
  } catch (error: unknown) {
    await client.query("ROLLBACK");
    if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
      throw new AdminServiceError("duplicate_product", "The slug or SKU is already in use.", 409);
    }
    throw error;
  } finally {
    client.release();
  }
}

export async function getProductImages(productId: string) {
  return (await pool.query<{ id:string; alt_text:string; position:number; is_primary:boolean }>(
    "SELECT id,alt_text,position,is_primary FROM product_images WHERE product_id=$1 ORDER BY position,id",
    [productId],
  )).rows;
}

export async function setProductActive(admin: AdminIdentity, productId: string, active: boolean): Promise<void> {
  await enforceAdminMutationRateLimit(admin.id, "product");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const existing = await client.query<{ active: boolean }>("SELECT active FROM products WHERE id=$1 FOR UPDATE", [productId]);
    if (!existing.rows[0]) throw new AdminServiceError("product_not_found", "Product not found.", 404);
    if (existing.rows[0].active !== active) {
      await client.query("UPDATE products SET active=$1, updated_at=now() WHERE id=$2", [active, productId]);
      await writeAudit(client, admin.id, { action: active ? "product.activated" : "product.deactivated", entityType: "product", entityId: productId, before: existing.rows[0], after: { active } });
    }
    await client.query("COMMIT");
  } catch (error: unknown) {
    await client.query("ROLLBACK");
    throw error;
  } finally { client.release(); }
}

export async function adjustInventory(
  admin: AdminIdentity,
  input: z.infer<typeof inventoryAdjustmentSchema>,
): Promise<void> {
  await enforceAdminMutationRateLimit(admin.id, "inventory", 40);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const row = await client.query<{ stock_quantity: number }>(
      "SELECT stock_quantity FROM products WHERE id=$1 FOR UPDATE",
      [input.productId],
    );
    const previous = row.rows[0]?.stock_quantity;
    if (previous === undefined) throw new AdminServiceError("product_not_found", "Product not found.", 404);
    const next = previous + input.quantityChange;
    if (next < 0) throw new AdminServiceError("negative_inventory", "Stock cannot become negative.", 409);
    const reservations = await client.query<{ reserved: number }>(
      `SELECT COALESCE(sum(quantity),0)::int AS reserved FROM inventory_reservations
        WHERE product_id=$1 AND released_at IS NULL AND consumed_at IS NULL AND expires_at > now()`,
      [input.productId],
    );
    if (next < (reservations.rows[0]?.reserved ?? 0)) {
      throw new AdminServiceError("reserved_inventory", "Stock cannot be reduced below active reservations.", 409);
    }
    await client.query("UPDATE products SET stock_quantity=$1, updated_at=now() WHERE id=$2", [next, input.productId]);
    await client.query(
      `INSERT INTO inventory_movements
        (product_id,admin_id,quantity_change,previous_quantity,new_quantity,reason,created_at,updated_at)
       VALUES ($1,$2,$3,$4,$5,$6,now(),now())`,
      [input.productId, admin.id, input.quantityChange, previous, next, input.reason],
    );
    await writeAudit(client, admin.id, { action: "inventory.adjusted", entityType: "product", entityId: input.productId, before: { stockQuantity: previous }, after: { stockQuantity: next, reason: input.reason } });
    await client.query("COMMIT");
  } catch (error: unknown) {
    await client.query("ROLLBACK"); throw error;
  } finally { client.release(); }
}

export async function listInventory(search = "", limit = adminPageSize, offset = 0) {
  return (await pool.query<{
    id: string; name: string; sku: string | null; stock_quantity: number;
    reserved_quantity: number; available_quantity: number; updated_at: Date; total_count: number;
    low_stock_threshold: number;
  }>(
    `WITH settings AS (SELECT COALESCE((SELECT low_stock_threshold FROM store_settings WHERE id='default'),10) AS threshold),
      reserved AS (
        SELECT product_id, sum(quantity)::int AS quantity FROM inventory_reservations
         WHERE released_at IS NULL AND consumed_at IS NULL AND expires_at > now() GROUP BY product_id
      )
     SELECT count(*) OVER()::int AS total_count,p.id,p.name,p.sku,p.stock_quantity,COALESCE(r.quantity,0)::int AS reserved_quantity,
            (p.stock_quantity-COALESCE(r.quantity,0))::int AS available_quantity,
            p.updated_at,s.threshold AS low_stock_threshold
       FROM products p CROSS JOIN settings s LEFT JOIN reserved r ON r.product_id=p.id
      WHERE ($1='%%' OR p.name ILIKE $1 OR COALESCE(p.sku,'') ILIKE $1)
      ORDER BY available_quantity, p.name, p.id LIMIT $2 OFFSET $3`,
    [`%${search.trim()}%`, limit, offset],
  )).rows;
}

export async function listInventoryMovements(limit = adminPageSize, offset = 0, search = "") {
  return (await pool.query<{
    total_count: number; id: string; product_name: string; quantity_change: number; previous_quantity: number;
    new_quantity: number; reason: string; admin_email: string; created_at: Date;
  }>(
    `SELECT count(*) OVER()::int AS total_count,m.id,p.name AS product_name,m.quantity_change,m.previous_quantity,m.new_quantity,
            m.reason,a.email AS admin_email,m.created_at
       FROM inventory_movements m JOIN products p ON p.id=m.product_id JOIN admins a ON a.id=m.admin_id
      WHERE ($3='%%' OR p.name ILIKE $3 OR p.sku ILIKE $3)
      ORDER BY m.created_at DESC,m.id DESC LIMIT $1 OFFSET $2`, [limit, offset, `%${search.trim()}%`],
  )).rows;
}

export type OrderFilters = { range?: { from: string; to: string }; pageSize?: number; column?: unknown; search?: string; status?: string; payment?: string; sort?: "oldest" | "newest"; page?: number };

export async function listOrders(filters: OrderFilters = {}) {
  const order = sortPrefix({
    reference: "o.reference", customer: "o.customer_name", email: "lower(o.customer_email)", order: "o.status::text",
    payment: "p.status::text", total: "o.total_paise", date: "o.created_at",
  }, filters.column);
  const page = Math.max(1, filters.page ?? 1);
  const limit = filters.pageSize ?? adminPageSize;
  const search = `%${filters.search?.trim() ?? ""}%`;
  const result = await pool.query<{
    id: string; reference: string; customer_name: string; customer_email: string; customer_phone: string;
    status: string; payment_status: string; total_paise: number; created_at: Date;
    total_count: number;
  }>(
    `SELECT o.id,o.reference,o.customer_name,o.customer_email,o.customer_phone,o.status::text,
            p.status::text AS payment_status,o.total_paise,o.created_at,
            count(*) OVER()::int AS total_count
       FROM orders o JOIN payments p ON p.order_id=o.id
      WHERE ($1='%%' OR o.reference ILIKE $1 OR o.customer_name ILIKE $1 OR o.customer_phone ILIKE $1 OR o.customer_email ILIKE $1)
        AND ($2='all' OR o.status::text=$2)
        AND ($3='all' OR p.status::text=$3)
        AND ($7::date IS NULL OR o.created_at >= ($7::date::timestamp AT TIME ZONE 'Asia/Kolkata'))
        AND ($8::date IS NULL OR o.created_at < (($8::date + 1)::timestamp AT TIME ZONE 'Asia/Kolkata'))
      ORDER BY ${order}CASE WHEN $4='oldest' THEN o.created_at END ASC,
               CASE WHEN $4<>'oldest' THEN o.created_at END DESC, o.id DESC
      LIMIT $5 OFFSET $6`,
    [search, filters.status ?? "all", filters.payment ?? "all", filters.sort ?? "newest", limit, (page - 1) * limit,
      filters.range?.from ?? null, filters.range?.to ?? null],
  );
  return {
    rows: result.rows,
    page,
    pages: Math.max(1, Math.ceil((result.rows[0]?.total_count ?? 0) / limit)),
    quickStatuses: ["all", ...Object.keys(validTransitions)],
  };
}

export async function getOrderDetails(id: string) {
  const [order, items, history, reservations, refundRows] = await Promise.all([
    pool.query<Record<string, unknown>>(
      `SELECT o.*,p.id AS payment_id,p.status::text AS payment_status,p.provider_status,
              p.razorpay_order_id,p.razorpay_payment_id,p.amount_paise,p.refunded_amount_paise,
              p.signature_verified_at,p.paid_at,p.failed_at,p.refunded_at,p.requires_review,p.review_reason
         FROM orders o JOIN payments p ON p.order_id=o.id WHERE o.id=$1 LIMIT 1`, [id]),
    pool.query<Record<string, unknown>>("SELECT * FROM order_items WHERE order_id=$1 ORDER BY created_at", [id]),
    pool.query<Record<string, unknown>>(
      `SELECT h.*,a.name AS admin_name,a.email AS admin_email FROM order_status_history h JOIN admins a ON a.id=h.admin_id
        WHERE h.order_id=$1 ORDER BY h.created_at,h.id`, [id]),
    pool.query<Record<string, unknown>>("SELECT * FROM inventory_reservations WHERE order_id=$1 ORDER BY created_at", [id]),
    pool.query<Record<string, unknown>>(
      `SELECT r.* FROM refunds r JOIN payments p ON p.id=r.payment_id WHERE p.order_id=$1 ORDER BY r.created_at DESC`, [id]),
  ]);
  return order.rows[0] ? { order: order.rows[0], items: items.rows, history: history.rows, reservations: reservations.rows, refunds: refundRows.rows } : null;
}

export const validTransitions: Readonly<Record<string, readonly string[]>> = {
  confirmed: ["processing", "packed", "shipped", "delivered", "cancelled"],
  processing: ["packed", "shipped", "delivered", "cancelled"],
  packed: ["shipped", "delivered", "cancelled"],
  shipped: ["delivered"],
  delivered: [],
};

export async function updateOrderStatus(admin: AdminIdentity, orderId: string, expectedStatus: string, nextStatus: string, reason?: string) {
  await enforceAdminMutationRateLimit(admin.id, "order-status");
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const current = await client.query<{ status: string; payment_status: string }>(
      `SELECT o.status::text,p.status::text AS payment_status FROM orders o JOIN payments p ON p.order_id=o.id
        WHERE o.id=$1 FOR UPDATE OF o,p`, [orderId],
    );
    const row = current.rows[0];
    if (!row) throw new AdminServiceError("order_not_found", "Order not found.", 404);
    if (row.status !== expectedStatus) {
      throw new AdminServiceError("status_changed", "The order status changed. Review the latest status and try again.", 409);
    }
    if (!(validTransitions[row.status] ?? []).includes(nextStatus)) {
      throw new AdminServiceError("invalid_transition", `Cannot move an order from ${row.status} to ${nextStatus}.`, 409);
    }
    if (row.payment_status !== "paid" && nextStatus !== "cancelled") {
      throw new AdminServiceError("payment_required", "Unpaid orders cannot enter fulfilment.", 409);
    }
    await client.query("UPDATE orders SET status=$1,updated_at=now() WHERE id=$2", [nextStatus, orderId]);
    await client.query(
      `INSERT INTO order_status_history (order_id,admin_id,previous_status,new_status,reason,created_at)
       VALUES ($1,$2,$3,$4,$5,now())`, [orderId, admin.id, row.status, nextStatus, reason || null],
    );
    await writeAudit(client, admin.id, { action: "order.status_updated", entityType: "order", entityId: orderId, before: { status: row.status }, after: { status: nextStatus, reason } });
    await client.query("COMMIT");
  } catch (error: unknown) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
}

export async function listPayments(search = "", status = "all", page = 1, sort?: unknown, pageSize = adminPageSize) {
  const order = sortPrefix({
    method: "p.payment_method", amount: "p.amount_paise", refunded: "p.refunded_amount_paise", status: "p.status::text",
  }, sort);
  return (await pool.query<Record<string, unknown>>(
    `SELECT count(*) OVER()::int AS total_count,p.*,o.reference FROM payments p JOIN orders o ON o.id=p.order_id
      WHERE ($1='%%' OR COALESCE(p.razorpay_payment_id,'') ILIKE $1 OR p.razorpay_order_id ILIKE $1 OR o.reference ILIKE $1)
        AND ($2='all' OR p.status::text=$2)
      ORDER BY ${order}p.created_at DESC,p.id DESC LIMIT $3 OFFSET $4`,
    [`%${search.trim()}%`, status, pageSize, (page - 1) * pageSize],
  )).rows;
}

export async function listRefunds(search = "", status = "all", page = 1, pageSize = adminPageSize) {
  return (await pool.query<Record<string, unknown>>(
    `SELECT count(*) OVER()::int AS total_count,r.*,p.razorpay_payment_id,o.reference,a.email AS admin_email
       FROM refunds r JOIN payments p ON p.id=r.payment_id JOIN orders o ON o.id=p.order_id
       JOIN admins a ON a.id=r.admin_id
      WHERE ($1='%%' OR o.reference ILIKE $1 OR r.razorpay_refund_id ILIKE $1
             OR p.razorpay_payment_id ILIKE $1 OR a.email ILIKE $1 OR r.reason ILIKE $1)
        AND ($2='all' OR r.status::text=$2)
      ORDER BY r.created_at DESC,r.id DESC LIMIT $3 OFFSET $4`,
    [`%${search.trim()}%`, status, pageSize, (page - 1) * pageSize],
  )).rows;
}

export async function listAuditActions() {
  const { rows } = await pool.query<{ action: string }>(
    "SELECT DISTINCT action FROM admin_audit_logs ORDER BY action",
  );
  return rows.map(({ action }) => action);
}

export async function listAuditLogs({ category, action, search, limit, offset }: {
  category: string;
  action: string;
  search: string;
  limit: number;
  offset: number;
}) {
  return (await pool.query<{
    total_count: number; id: string; admin_email: string; action: string; entity_type: string;
    entity_id: string; created_at: Date;
  }>(
    `SELECT count(*) OVER()::int AS total_count,l.id,a.email AS admin_email,l.action,l.entity_type,l.entity_id,l.created_at
       FROM admin_audit_logs l JOIN admins a ON a.id=l.admin_id
      WHERE ($1 = '' OR split_part(l.action, '.', 1) = $1)
        AND ($2 = '' OR l.action = $2)
        AND ($3 = '' OR strpos(lower(a.email), lower($3)) > 0
             OR strpos(lower(l.entity_id), lower($3)) > 0
             OR strpos(lower(l.action), lower($3)) > 0)
      ORDER BY l.created_at DESC, l.id DESC LIMIT $4 OFFSET $5`,
    [category, action, search, limit, offset],
  )).rows;
}

export async function getStoreSettings() {
  await pool.query("INSERT INTO store_settings (id) VALUES ('default') ON CONFLICT (id) DO NOTHING");
  const result = await pool.query<{
    store_name: string; contact_information: string; support_email: string; support_phone: string;
    support_hours: string; support_instructions: string;
    default_shipping_paise: number; free_shipping_threshold_paise: number; low_stock_threshold: number; announcement: string;
  }>(
    `SELECT store_name,contact_information,support_email,support_phone,support_hours,support_instructions,default_shipping_paise,
            free_shipping_threshold_paise,low_stock_threshold,announcement FROM store_settings WHERE id='default'`,
  );
  return result.rows[0];
}

export async function updateStoreSettings(
  admin: AdminIdentity,
  input: z.infer<typeof settingsInputSchema>,
): Promise<void> {
  await enforceAdminMutationRateLimit(admin.id, "settings", 15);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const before = await client.query<Record<string, unknown>>("SELECT * FROM store_settings WHERE id='default' FOR UPDATE");
    await client.query(
      `INSERT INTO store_settings
        (id,store_name,contact_information,support_email,support_phone,support_hours,support_instructions,default_shipping_paise,
         free_shipping_threshold_paise,low_stock_threshold,announcement,created_at,updated_at)
       VALUES ('default',$1,$2,$3,$4,$5,$6,$7,$8,$9,$10,now(),now())
       ON CONFLICT (id) DO UPDATE SET store_name=EXCLUDED.store_name,
         contact_information=EXCLUDED.contact_information,support_email=EXCLUDED.support_email,
         support_phone=EXCLUDED.support_phone,support_hours=EXCLUDED.support_hours,
         support_instructions=EXCLUDED.support_instructions,default_shipping_paise=EXCLUDED.default_shipping_paise,
         free_shipping_threshold_paise=EXCLUDED.free_shipping_threshold_paise,
         low_stock_threshold=EXCLUDED.low_stock_threshold,announcement=EXCLUDED.announcement,updated_at=now()`,
      [input.storeName,input.contactInformation,input.supportEmail,input.supportPhone,
       input.supportHours,input.supportInstructions,
       input.defaultShippingPaise,input.freeShippingThresholdPaise,input.lowStockThreshold,input.announcement],
    );
    await writeAudit(client, admin.id, { action: "settings.updated", entityType: "store_settings", entityId: "default", before: before.rows[0], after: input });
    await client.query("COMMIT");
  } catch (error: unknown) { await client.query("ROLLBACK"); throw error; }
  finally { client.release(); }
}

export function hashIdempotencyKey(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}
