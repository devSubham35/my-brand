import assert from "node:assert/strict";
import { createHash, createHmac, randomUUID } from "node:crypto";

import { config } from "dotenv";
import pg from "pg";

import { withVerifiedPostgresSsl } from "../src/lib/postgres-url";

config({ path: ".env.local" });

const rawDatabaseUrl = process.env.DATABASE_URL;
if (!rawDatabaseUrl) throw new Error("DATABASE_URL is required");
const databaseUrl = withVerifiedPostgresSsl(rawDatabaseUrl);
const rateLimitSecret = process.env.NEON_AUTH_COOKIE_SECRET;
if (!rateLimitSecret) throw new Error("NEON_AUTH_COOKIE_SECRET is required");

const baseUrl = process.env.CHECKOUT_TEST_BASE_URL ?? "http://localhost:3000";
const pool = new pg.Pool({ connectionString: databaseUrl, max: 4 });
const testPrefix = `phase3-test-${Date.now()}`;
const authEmail = `${testPrefix}@example.com`;
const authPassword = `Checkout!${randomUUID()}Aa1`;
const otherAuthEmail = `${testPrefix}-other@example.com`;
const otherAuthPassword = `Checkout!${randomUUID()}Bb2`;
let authCookie = "";
let authUserId = "";
let otherAuthCookie = "";
let requestNumber = 1;

type JsonRecord = Record<string, unknown>;

const customer = {
  fullName: "Checkout Test Customer",
  email: "checkout-test@example.com",
  phone: "9876543210",
  postalCode: "403001",
  state: "Goa",
  city: "Panaji",
  address: "42 Test Street, Market Road",
  landmark: "Test Clock Tower",
};

async function createProduct(stockQuantity: number, pricePaise = 12_345) {
  const id = randomUUID();
  const slug = `${testPrefix}-${id.slice(0, 8)}`;
  await pool.query(
    `INSERT INTO products
      (id, slug, name, description, price_paise,
       pack_size_grams, ingredients, stock_quantity, featured, active,
       created_at, updated_at)
     VALUES ($1, $2, 'Phase 3 Test Product', 'Temporary checkout test product',
       $3, 70, ARRAY['makhana'], $4,
       false, true, now(), now())`,
    [id, slug, pricePaise, stockQuantity],
  );
  return id;
}

async function checkout(
  productId: string,
  quantity: number,
  key = randomUUID(),
  overrides: Partial<typeof customer> = {},
) {
  const response = await fetch(`${baseUrl}/api/checkout`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "idempotency-key": key,
      "x-forwarded-for": `198.51.100.${requestNumber++}`,
      cookie: authCookie,
    },
    body: JSON.stringify({
      ...customer,
      ...overrides,
      items: [{ productId, quantity }],
    }),
  });
  const body = (await response.json()) as JsonRecord;
  return { response, body, key };
}

function cookiesFrom(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((value) => value.split(";", 1)[0])
    .join("; ");
}

async function createTestCustomer() {
  const response = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: baseUrl },
    body: JSON.stringify({
      name: "Checkout Test Customer",
      email: authEmail,
      password: authPassword,
    }),
  });
  assert.equal(response.status, 200, `Test customer signup failed: ${await response.text()}`);
  authCookie = cookiesFrom(response);
  assert.ok(authCookie, "Signup should create an authentication session cookie");
  const user = await pool.query<{ id: string }>(
    `SELECT id FROM neon_auth."user" WHERE email = $1`,
    [authEmail],
  );
  authUserId = user.rows[0]?.id ?? "";
  assert.match(authUserId, /^[0-9a-f-]{36}$/i);
}

async function createOtherTestCustomer() {
  const response = await fetch(`${baseUrl}/api/auth/sign-up/email`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: baseUrl },
    body: JSON.stringify({
      name: "Other Checkout Customer",
      email: otherAuthEmail,
      password: otherAuthPassword,
    }),
  });
  assert.equal(response.status, 200, `Second test customer signup failed: ${await response.text()}`);
  otherAuthCookie = cookiesFrom(response);
  assert.ok(otherAuthCookie);
}

function stringValue(record: JsonRecord, key: string): string {
  const value = record[key];
  assert.equal(typeof value, "string", `${key} should be a string`);
  return value;
}

async function clearFixtureCheckoutLimit() {
  if (!authUserId) return;
  const hash = createHmac("sha256", rateLimitSecret).update(`checkout-rate:account:${authUserId}`).digest("hex");
  await pool.query("DELETE FROM checkout_rate_limits WHERE key_hash=$1", [hash]);
}

async function cleanup() {
  await clearFixtureCheckoutLimit();
  const orderIdsResult = await pool.query<{ id: string }>(
    `SELECT DISTINCT oi.order_id AS id
       FROM order_items oi
       JOIN products p ON p.id = oi.product_id
      WHERE p.slug LIKE $1`,
    [`${testPrefix}%`],
  );
  const orderIds = orderIdsResult.rows.map(({ id }) => id);
  if (orderIds.length > 0) {
    await pool.query("DELETE FROM payments WHERE order_id = ANY($1::uuid[])", [orderIds]);
    await pool.query("DELETE FROM inventory_reservations WHERE order_id = ANY($1::uuid[])", [orderIds]);
    await pool.query("DELETE FROM order_items WHERE order_id = ANY($1::uuid[])", [orderIds]);
    await pool.query("DELETE FROM orders WHERE id = ANY($1::uuid[])", [orderIds]);
  }
  await pool.query(
    `DELETE FROM customers WHERE auth_user_id IN (
       SELECT id FROM neon_auth."user" WHERE email = ANY($1::text[])
     )`,
    [[authEmail, otherAuthEmail]],
  );
  await pool.query("DELETE FROM products WHERE slug LIKE $1", [`${testPrefix}%`]);
  const testRateLimitKeys = Array.from({ length: 64 }, (_, index) =>
    createHmac("sha256", rateLimitSecret)
      .update(`checkout-rate:198.51.100.${index + 1}`)
      .digest("hex"),
  );
  testRateLimitKeys.push(
    createHmac("sha256", rateLimitSecret)
      .update("payment-rate:initiate:198.51.100.200")
      .digest("hex"),
  );
  await pool.query(
    "DELETE FROM checkout_rate_limits WHERE key_hash = ANY($1::text[])",
    [testRateLimitKeys],
  );
  await pool.query(`DELETE FROM neon_auth."user" WHERE email = ANY($1::text[])`, [
    [authEmail, otherAuthEmail],
  ]);
}

async function run() {
  await cleanup();
  const results: string[] = [];

  const unauthenticated = await fetch(`${baseUrl}/api/checkout`, {
    method: "POST",
    headers: { "content-type": "application/json", "idempotency-key": randomUUID() },
    body: JSON.stringify({ ...customer, items: [] }),
  });
  assert.equal(unauthenticated.status, 401);
  results.push("guest checkout blocked: PASS");
  await createTestCustomer();

  const validProduct = await createProduct(20);
  const validKey = randomUUID();
  const valid = await checkout(validProduct, 2, validKey);
  assert.equal(valid.response.status, 201);
  const validReference = stringValue(valid.body, "orderReference");
  const validToken = stringValue(valid.body, "confirmationToken");
  const validDb = await pool.query<{
    auth_user_id: string;
    account_email: string;
    customer_email: string;
    status: string;
    payment_status: string;
    quantity: number;
    unit_price_paise: number;
    reservation_count: number;
  }>(
    `SELECT c.auth_user_id, c.email AS account_email, o.customer_email,
            o.status, p.status AS payment_status, oi.quantity,
            oi.unit_price_paise,
            (SELECT count(*)::int FROM inventory_reservations r WHERE r.order_id = o.id) AS reservation_count
       FROM orders o
       JOIN payments p ON p.order_id = o.id
       JOIN order_items oi ON oi.order_id = o.id
       JOIN customers c ON c.id = o.customer_id
      WHERE o.reference = $1`,
    [validReference],
  );
  assert.deepEqual(validDb.rows[0], {
    auth_user_id: authUserId,
    account_email: authEmail,
    customer_email: customer.email,
    status: "pending_payment",
    payment_status: "pending",
    quantity: 2,
    unit_price_paise: 12_345,
    reservation_count: 1,
  });
  results.push("valid checkout with authenticated order ownership: PASS");

  await createOtherTestCustomer();
  const crossCustomerPayment = await fetch(`${baseUrl}/api/payments/razorpay/initiate`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      cookie: otherAuthCookie,
      "x-forwarded-for": "198.51.100.200",
    },
    body: JSON.stringify({
      orderReference: validReference,
      confirmationToken: validToken,
    }),
  });
  assert.equal(crossCustomerPayment.status, 404);
  results.push("cross-customer order API access blocked: PASS");

  const invalidPhone = await checkout(validProduct, 1, randomUUID(), { phone: "12345" });
  assert.equal(invalidPhone.response.status, 400);
  results.push("invalid Indian phone: PASS");
  const invalidPin = await checkout(validProduct, 1, randomUUID(), { postalCode: "01234" });
  assert.equal(invalidPin.response.status, 400);
  results.push("invalid PIN code: PASS");

  const outOfStockProduct = await createProduct(0);
  const outOfStock = await checkout(outOfStockProduct, 1);
  assert.equal(outOfStock.response.status, 409);
  assert.equal(outOfStock.body.code, "insufficient_stock");
  results.push("out-of-stock product: PASS");

  const priceProduct = await createProduct(5, 10_000);
  const cartPrice = 10_000;
  await pool.query("UPDATE products SET price_paise = 17_500 WHERE id = $1", [priceProduct]);
  const repriced = await checkout(priceProduct, 1);
  assert.equal(repriced.response.status, 201);
  const repricedReference = stringValue(repriced.body, "orderReference");
  const snapshot = await pool.query<{ unit_price_paise: number }>(
    `SELECT oi.unit_price_paise FROM order_items oi
      JOIN orders o ON o.id = oi.order_id WHERE o.reference = $1`,
    [repricedReference],
  );
  assert.equal(cartPrice, 10_000);
  assert.equal(snapshot.rows[0]?.unit_price_paise, 17_500);
  results.push("server reprices changed cart price: PASS");

  const duplicate = await checkout(validProduct, 2, validKey);
  assert.equal(duplicate.response.status, 200);
  assert.equal(duplicate.body.orderReference, validReference);
  assert.equal(duplicate.body.idempotent, true);
  const duplicateCount = await pool.query<{ count: number }>(
    "SELECT count(*)::int AS count FROM orders WHERE idempotency_key_hash = $1",
    [createHash("sha256").update(`${authUserId}:${validKey}`).digest("hex")],
  );
  assert.equal(duplicateCount.rows[0]?.count, 1);
  results.push("duplicate checkout/idempotency: PASS");

  await clearFixtureCheckoutLimit();
  const concurrentProduct = await createProduct(1);
  const concurrent = await Promise.all([
    checkout(concurrentProduct, 1),
    checkout(concurrentProduct, 1),
  ]);
  assert.deepEqual(
    concurrent.map(({ response }) => response.status).sort(),
    [201, 409],
  );
  results.push("concurrent stock reservation: PASS");

  const expiryProduct = await createProduct(1);
  const expiring = await checkout(expiryProduct, 1);
  assert.equal(expiring.response.status, 201);
  const expiringReference = stringValue(expiring.body, "orderReference");
  await pool.query(
    "UPDATE orders SET reservation_expires_at = now() - interval '1 minute' WHERE reference = $1",
    [expiringReference],
  );
  await pool.query(
    "UPDATE inventory_reservations SET expires_at = now() - interval '1 minute' WHERE order_id = (SELECT id FROM orders WHERE reference = $1)",
    [expiringReference],
  );
  const afterExpiry = await checkout(expiryProduct, 1);
  assert.equal(afterExpiry.response.status, 201);
  const readExpiry = () => pool.query<{
    status: string;
    payment_status: string;
    released: boolean;
  }>(
    `SELECT o.status, p.status AS payment_status,
            (r.released_at IS NOT NULL) AS released
       FROM orders o JOIN payments p ON p.order_id = o.id
       JOIN inventory_reservations r ON r.order_id = o.id
      WHERE o.reference = $1`,
    [expiringReference],
  );
  let expiredDb = await readExpiry();
  const deadline = Date.now() + 5000;
  while (expiredDb.rows[0]?.status === "pending_payment" && Date.now() < deadline) {
    await new Promise(resolve => setTimeout(resolve, 50));
    expiredDb = await readExpiry();
  }
  assert.deepEqual(expiredDb.rows[0], {
    status: "expired",
    payment_status: "failed",
    released: true,
  });
  results.push("expired reservation release/reuse: PASS");

  const rollbackProduct = await createProduct(2, 2_147_483_000);
  const rollbackKey = randomUUID();
  const rollback = await checkout(rollbackProduct, 2, rollbackKey);
  assert.equal(rollback.response.status, 500);
  const rollbackCount = await pool.query<{ count: number }>(
    "SELECT count(*)::int AS count FROM orders WHERE idempotency_key_hash = $1",
    [createHash("sha256").update(`${authUserId}:${rollbackKey}`).digest("hex")],
  );
  assert.equal(rollbackCount.rows[0]?.count, 0);
  results.push("database transaction rollback: PASS");

  const confirmation = await fetch(
    `${baseUrl}/orders/${encodeURIComponent(validReference)}/confirmation?token=${encodeURIComponent(validToken)}`,
    { headers: { cookie: authCookie } },
  );
  const confirmationHtml = await confirmation.text();
  assert.equal(confirmation.status, 200);
  assert.match(confirmationHtml, new RegExp(validReference));
  const privatePage = await fetch(
    `${baseUrl}/orders/${encodeURIComponent(validReference)}/confirmation?token=wrong-token`,
    { headers: { cookie: authCookie } },
  );
  const privateHtml = await privatePage.text();
  assert.match(privateHtml, /This order is private/i);
  assert.doesNotMatch(privateHtml, /Checkout Test Customer/);
  results.push("protected order confirmation: PASS");

  console.log(results.join("\n"));
}

try {
  await run();
} finally {
  await cleanup();
  await pool.end();
}
