import { relations, sql } from "drizzle-orm";
import {
  boolean,
  check,
  customType,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const timestamps = {
  createdAt: timestamp("created_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
};

export const orderStatus = pgEnum("order_status", [
  "pending_payment",
  "confirmed",
  "processing",
  "packed",
  "shipped",
  "delivered",
  "cancelled",
  "expired",
]);

export const paymentStatus = pgEnum("payment_status", [
  "pending",
  "paid",
  "failed",
  "refunded",
]);

export const refundStatus = pgEnum("refund_status", [
  "pending",
  "processed",
  "failed",
]);

export type ShippingAddress = {
  line1: string;
  landmark?: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
};

export type NutritionFacts = {
  servingSizeGrams: number;
  energyKcal: number;
  proteinGrams: number;
  carbohydratesGrams: number;
  fatGrams: number;
  fiberGrams: number;
};

export const admins = pgTable(
  "admins",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    authUserId: uuid("auth_user_id"),
    email: text("email").notNull(),
    name: text("name"),
    passwordHash: text("password_hash"),
    invitationHash: text("invitation_hash").unique(),
    invitationExpiresAt: timestamp("invitation_expires_at", { withTimezone: true }),
    active: boolean("active").default(true).notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("admins_email_idx").on(table.email),
    uniqueIndex("admins_auth_user_id_idx").on(table.authUserId),
  ],
);

export const adminChallenges = pgTable("admin_challenges", {
  adminId: uuid("admin_id").primaryKey().references(() => admins.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull(),
  mode: text("mode").notNull(),
  proofHash: text("proof_hash").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  resendAt: timestamp("resend_at", { withTimezone: true }).notNull(),
});

export const adminCodes = pgTable("admin_codes", {
  adminId: uuid("admin_id").notNull().references(() => admins.id, { onDelete: "cascade" }),
  purpose: text("purpose").notNull(),
  codeHash: text("code_hash").notNull(),
  proofHash: text("proof_hash"),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  resendAt: timestamp("resend_at", { withTimezone: true }).notNull(),
}, (table) => [uniqueIndex("admin_codes_purpose_idx").on(table.adminId, table.purpose)]);

export const adminSessions = pgTable("admin_sessions", {
  sessionId: text("session_id").primaryKey(),
  adminId: uuid("admin_id").notNull().references(() => admins.id, { onDelete: "cascade" }),
  emailOtp: boolean("email_otp").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
});

export const customers = pgTable(
  "customers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    authUserId: uuid("auth_user_id").notNull(),
    name: text("name").notNull(),
    email: text("email").notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("customers_auth_user_id_idx").on(table.authUserId),
    index("customers_email_idx").on(table.email),
  ],
);

export const products = pgTable(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    sku: text("sku"),
    pricePaise: integer("price_paise").notNull(),
    compareAtPricePaise: integer("compare_at_price_paise"),
    packSizeGrams: integer("pack_size_grams").default(70).notNull(),
    sampleIngredients: boolean("sample_ingredients").notNull().default(false),
    benefits: text("benefits").notNull().default(""),
    ingredients: text("ingredients").array().default([]).notNull(),
    nutrition: jsonb("nutrition").$type<NutritionFacts>(),
    stockQuantity: integer("stock_quantity").default(0).notNull(),
    featured: boolean("featured").default(false).notNull(),
    active: boolean("active").default(true).notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("products_slug_idx").on(table.slug),
    uniqueIndex("products_sku_idx").on(table.sku),
    check("products_price_paise_check", sql`${table.pricePaise} >= 0`),
    check(
      "products_compare_at_price_paise_check",
      sql`${table.compareAtPricePaise} IS NULL OR ${table.compareAtPricePaise} >= ${table.pricePaise}`,
    ),
    check("products_pack_size_check", sql`${table.packSizeGrams} > 0`),
    check("products_stock_quantity_check", sql`${table.stockQuantity} >= 0`),
  ],
);

export const productImages = pgTable(
  "product_images",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade" }),
    objectKey: text("object_key").notNull(),
    altText: text("alt_text").notNull(),
    position: integer("position").default(0).notNull(),
    isPrimary: boolean("is_primary").default(false).notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("product_images_object_key_idx").on(table.objectKey),
    index("product_images_product_position_idx").on(
      table.productId,
      table.position,
    ),
    check("product_images_position_check", sql`${table.position} >= 0`),
  ],
);

export const orders = pgTable(
  "orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    customerId: uuid("customer_id").references(() => customers.id, {
      onDelete: "restrict",
    }),
    reference: text("reference").notNull(),
    reviewPromptedAt: timestamp("review_prompted_at", { withTimezone: true }),
    customerSeenAt: timestamp("customer_seen_at", { withTimezone: true }),
    reviewInviteSeenAt: timestamp("review_invite_seen_at", { withTimezone: true }),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    confirmationTokenHash: text("confirmation_token_hash").notNull(),
    customerName: text("customer_name").notNull(),
    customerEmail: text("customer_email").notNull(),
    customerPhone: text("customer_phone").notNull(),
    shippingAddress: jsonb("shipping_address")
      .$type<ShippingAddress>()
      .notNull(),
    status: orderStatus("status").default("pending_payment").notNull(),
    reservationExpiresAt: timestamp("reservation_expires_at", {
      withTimezone: true,
    }).notNull(),
    subtotalPaise: integer("subtotal_paise").notNull(),
    shippingPaise: integer("shipping_paise").default(0).notNull(),
    totalPaise: integer("total_paise").notNull(),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("orders_reference_idx").on(table.reference),
    uniqueIndex("orders_idempotency_key_hash_idx").on(
      table.idempotencyKeyHash,
    ),
    uniqueIndex("orders_confirmation_token_hash_idx").on(
      table.confirmationTokenHash,
    ),
    index("orders_customer_email_idx").on(table.customerEmail),
    index("orders_customer_created_idx").on(table.customerId, table.createdAt),
    check("orders_subtotal_paise_check", sql`${table.subtotalPaise} >= 0`),
    check("orders_shipping_paise_check", sql`${table.shippingPaise} >= 0`),
    check("orders_total_paise_check", sql`${table.totalPaise} >= 0`),
  ],
);

export const orderItems = pgTable(
  "order_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    productName: text("product_name").notNull(),
    quantity: integer("quantity").notNull(),
    unitPricePaise: integer("unit_price_paise").notNull(),
    lineTotalPaise: integer("line_total_paise").notNull(),
    ...timestamps,
  },
  (table) => [
    index("order_items_order_id_idx").on(table.orderId),
    index("order_items_product_id_idx").on(table.productId),
    check("order_items_quantity_check", sql`${table.quantity} > 0`),
    check(
      "order_items_unit_price_paise_check",
      sql`${table.unitPricePaise} >= 0`,
    ),
    check(
      "order_items_line_total_paise_check",
      sql`${table.lineTotalPaise} >= 0`,
    ),
  ],
);

export const reviewStatus = pgEnum("review_status", ["pending", "published", "rejected"]);

export const reviews = pgTable("reviews", {
  id: uuid("id").defaultRandom().primaryKey(),
  customerId: uuid("customer_id").notNull().references(() => customers.id),
  productId: uuid("product_id").notNull().references(() => products.id),
  orderItemId: uuid("order_item_id").notNull().references(() => orderItems.id),
  rating: integer("rating").notNull(),
  comment: text("comment").notNull().default(""),
  photos: customType<{ data: Buffer[] }>({ dataType: () => "bytea[]" })("photos").notNull().default(sql`ARRAY[]::bytea[]`),
  status: reviewStatus("status").default("pending").notNull(),
  rejectionReason: text("rejection_reason"),
  revision: integer("revision").default(1).notNull(),
  ...timestamps,
}, (table) => [
  uniqueIndex("reviews_customer_product_idx").on(table.customerId, table.productId),
  index("reviews_product_status_idx").on(table.productId, table.status),
  check("reviews_rating_check", sql`${table.rating} BETWEEN 1 AND 5`),
  check("reviews_comment_length", sql`char_length(${table.comment}) <= 600`),
  check("reviews_photo_limit", sql`cardinality(${table.photos}) <= 3`),
]);

export const payments = pgTable(
  "payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "restrict" }),
    razorpayOrderId: text("razorpay_order_id"),
    razorpayPaymentId: text("razorpay_payment_id"),
    status: paymentStatus("status").default("pending").notNull(),
    providerStatus: text("provider_status"),
    paymentMethod: text("payment_method"),
    currency: text("currency").default("INR").notNull(),
    amountPaise: integer("amount_paise").notNull(),
    refundedAmountPaise: integer("refunded_amount_paise").default(0).notNull(),
    signatureVerifiedAt: timestamp("signature_verified_at", {
      withTimezone: true,
    }),
    paidAt: timestamp("paid_at", { withTimezone: true }),
    failedAt: timestamp("failed_at", { withTimezone: true }),
    refundedAt: timestamp("refunded_at", { withTimezone: true }),
    requiresReview: boolean("requires_review").default(false).notNull(),
    reviewReason: text("review_reason"),
    webhookEventId: text("webhook_event_id"),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("payments_razorpay_order_id_idx").on(table.razorpayOrderId),
    uniqueIndex("payments_razorpay_payment_id_idx").on(
      table.razorpayPaymentId,
    ),
    uniqueIndex("payments_webhook_event_id_idx").on(table.webhookEventId),
    uniqueIndex("payments_order_id_idx").on(table.orderId),
    check("payments_amount_paise_check", sql`${table.amountPaise} >= 0`),
    check(
      "payments_refunded_amount_paise_check",
      sql`${table.refundedAmountPaise} >= 0`,
    ),
    check("payments_currency_check", sql`${table.currency} = 'INR'`),
  ],
);

export const inventoryReservations = pgTable(
  "inventory_reservations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    quantity: integer("quantity").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
    releasedAt: timestamp("released_at", { withTimezone: true }),
    consumedAt: timestamp("consumed_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("inventory_reservations_order_product_idx").on(
      table.orderId,
      table.productId,
    ),
    index("inventory_reservations_product_expiry_idx").on(
      table.productId,
      table.expiresAt,
    ),
    index("inventory_reservations_expiry_idx").on(table.expiresAt),
    check(
      "inventory_reservations_quantity_check",
      sql`${table.quantity} > 0`,
    ),
  ],
);

export const razorpayWebhookEvents = pgTable(
  "razorpay_webhook_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    eventId: text("event_id").notNull(),
    eventType: text("event_type").notNull(),
    payloadSha256: text("payload_sha256").notNull(),
    razorpayOrderId: text("razorpay_order_id"),
    razorpayPaymentId: text("razorpay_payment_id"),
    razorpayRefundId: text("razorpay_refund_id"),
    processingStatus: text("processing_status").default("processing").notNull(),
    processingMessage: text("processing_message"),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("razorpay_webhook_events_event_id_idx").on(table.eventId),
    index("razorpay_webhook_events_payment_id_idx").on(
      table.razorpayPaymentId,
    ),
    index("razorpay_webhook_events_order_id_idx").on(table.razorpayOrderId),
    uniqueIndex("razorpay_webhook_events_refund_event_idx").on(
      table.eventType,
      table.razorpayRefundId,
    ),
    check(
      "razorpay_webhook_events_status_check",
      sql`${table.processingStatus} IN ('processing', 'processed', 'ignored')`,
    ),
  ],
);

export const checkoutRateLimits = pgTable("checkout_rate_limits", {
  keyHash: text("key_hash").primaryKey(),
  windowStartedAt: timestamp("window_started_at", { withTimezone: true })
    .defaultNow()
    .notNull(),
  requestCount: integer("request_count").default(1).notNull(),
  ...timestamps,
});

export const inventoryMovements = pgTable(
  "inventory_movements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict" }),
    adminId: uuid("admin_id")
      .notNull()
      .references(() => admins.id, { onDelete: "restrict" }),
    quantityChange: integer("quantity_change").notNull(),
    previousQuantity: integer("previous_quantity").notNull(),
    newQuantity: integer("new_quantity").notNull(),
    reason: text("reason").notNull(),
    ...timestamps,
  },
  (table) => [
    index("inventory_movements_product_created_idx").on(
      table.productId,
      table.createdAt,
    ),
    check("inventory_movements_change_check", sql`${table.quantityChange} <> 0`),
    check("inventory_movements_previous_check", sql`${table.previousQuantity} >= 0`),
    check("inventory_movements_new_check", sql`${table.newQuantity} >= 0`),
  ],
);

export const orderStatusHistory = pgTable(
  "order_status_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    adminId: uuid("admin_id")
      .notNull()
      .references(() => admins.id, { onDelete: "restrict" }),
    previousStatus: orderStatus("previous_status").notNull(),
    newStatus: orderStatus("new_status").notNull(),
    reason: text("reason"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("order_status_history_order_created_idx").on(table.orderId, table.createdAt)],
);

export const refunds = pgTable(
  "refunds",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    paymentId: uuid("payment_id")
      .notNull()
      .references(() => payments.id, { onDelete: "restrict" }),
    adminId: uuid("admin_id")
      .notNull()
      .references(() => admins.id, { onDelete: "restrict" }),
    razorpayRefundId: text("razorpay_refund_id"),
    idempotencyKeyHash: text("idempotency_key_hash").notNull(),
    amountPaise: integer("amount_paise").notNull(),
    reason: text("reason").notNull(),
    status: refundStatus("status").default("pending").notNull(),
    providerStatus: text("provider_status"),
    processedAt: timestamp("processed_at", { withTimezone: true }),
    failedAt: timestamp("failed_at", { withTimezone: true }),
    ...timestamps,
  },
  (table) => [
    uniqueIndex("refunds_razorpay_refund_id_idx").on(table.razorpayRefundId),
    uniqueIndex("refunds_idempotency_key_hash_idx").on(table.idempotencyKeyHash),
    index("refunds_payment_created_idx").on(table.paymentId, table.createdAt),
    check("refunds_amount_paise_check", sql`${table.amountPaise} > 0`),
  ],
);

export const storeSettings = pgTable(
  "store_settings",
  {
    id: text("id").primaryKey().default("default"),
    storeName: text("store_name").default("BROS MAKHANA").notNull(),
    adminEmailOtp: boolean("admin_email_otp").default(false).notNull(),
    contactInformation: text("contact_information").default("").notNull(),
    supportEmail: text("support_email").default("").notNull(),
    supportPhone: text("support_phone").default("").notNull(),
    supportHours: text("support_hours").default("").notNull(),
    supportInstructions: text("support_instructions")
      .default("For order support, include your order reference. Never send card details, passwords or one-time passwords.")
      .notNull(),
    defaultShippingPaise: integer("default_shipping_paise").default(4900).notNull(),
    freeShippingThresholdPaise: integer("free_shipping_threshold_paise").default(49900).notNull(),
    lowStockThreshold: integer("low_stock_threshold").default(10).notNull(),
    announcement: text("announcement").default("").notNull(),
    ...timestamps,
  },
  (table) => [
    check("store_settings_shipping_check", sql`${table.defaultShippingPaise} >= 0`),
    check("store_settings_threshold_check", sql`${table.freeShippingThresholdPaise} >= 0`),
    check("store_settings_low_stock_check", sql`${table.lowStockThreshold} >= 0`),
  ],
);

export const adminAuditLogs = pgTable(
  "admin_audit_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    adminId: uuid("admin_id")
      .notNull()
      .references(() => admins.id, { onDelete: "restrict" }),
    action: text("action").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: text("entity_id").notNull(),
    before: jsonb("before").$type<Record<string, unknown>>(),
    after: jsonb("after").$type<Record<string, unknown>>(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index("admin_audit_logs_admin_created_idx").on(table.adminId, table.createdAt),
    index("admin_audit_logs_entity_idx").on(table.entityType, table.entityId),
  ],
);

export const ordersRelations = relations(orders, ({ many, one }) => ({
  customer: one(customers, {
    fields: [orders.customerId],
    references: [customers.id],
  }),
  items: many(orderItems),
  payments: many(payments),
  reservations: many(inventoryReservations),
}));

export const customersRelations = relations(customers, ({ many }) => ({
  orders: many(orders),
}));

export const productsRelations = relations(products, ({ many }) => ({
  orderItems: many(orderItems),
  reservations: many(inventoryReservations),
  images: many(productImages),
  inventoryMovements: many(inventoryMovements),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, {
    fields: [orderItems.orderId],
    references: [orders.id],
  }),
  product: one(products, {
    fields: [orderItems.productId],
    references: [products.id],
  }),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  order: one(orders, {
    fields: [payments.orderId],
    references: [orders.id],
  }),
}));

export const inventoryReservationsRelations = relations(
  inventoryReservations,
  ({ one }) => ({
    order: one(orders, {
      fields: [inventoryReservations.orderId],
      references: [orders.id],
    }),
    product: one(products, {
      fields: [inventoryReservations.productId],
      references: [products.id],
    }),
  }),
);
