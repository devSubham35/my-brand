import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

import { config } from "dotenv";
import pg from "pg";

import { signupSchema } from "../src/lib/auth/customer-contract";
import { withVerifiedPostgresSsl } from "../src/lib/postgres-url";

config({ path: ".env.local" });

const rawDatabaseUrl = process.env.DATABASE_URL;
if (!rawDatabaseUrl) throw new Error("DATABASE_URL is required");
const pool = new pg.Pool({ connectionString: withVerifiedPostgresSsl(rawDatabaseUrl), max: 1 });
const baseUrl = process.env.CHECKOUT_TEST_BASE_URL ?? "http://localhost:3000";
const email = `customer-auth-${Date.now()}@example.com`;
const password = `Customer!${randomUUID()}Aa1`;

const browserStorage = new Map<string, string>();
const localStorageMock = {
  getItem: (key: string) => browserStorage.get(key) ?? null,
  setItem: (key: string, value: string) => browserStorage.set(key, value),
  removeItem: (key: string) => browserStorage.delete(key),
};
Object.defineProperty(globalThis, "localStorage", {
  value: localStorageMock,
  configurable: true,
});
Object.defineProperty(globalThis, "window", {
  value: { localStorage: localStorageMock },
  configurable: true,
});

function cookiesFrom(response: Response): string {
  return response.headers.getSetCookie().map((value) => value.split(";", 1)[0]).join("; ");
}

function applySetCookies(current: string, response: Response): string {
  const jar = new Map(
    current
      .split("; ")
      .filter(Boolean)
      .map((entry) => {
        const separator = entry.indexOf("=");
        return [entry.slice(0, separator), entry.slice(separator + 1)] as const;
      }),
  );
  for (const setCookie of response.headers.getSetCookie()) {
    const pair = setCookie.split(";", 1)[0];
    const separator = pair.indexOf("=");
    const name = pair.slice(0, separator);
    const value = pair.slice(separator + 1);
    if (!value || /max-age=0/i.test(setCookie)) jar.delete(name);
    else jar.set(name, value);
  }
  return Array.from(jar, ([name, value]) => `${name}=${value}`).join("; ");
}

async function authRequest(path: string, body: Record<string, unknown>, cookie = "") {
  return fetch(`${baseUrl}/api/auth/${path}`, {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: baseUrl,
      ...(cookie ? { cookie } : {}),
    },
    body: JSON.stringify(body),
  });
}

async function cleanup() {
  const user = await pool.query<{ id: string }>(`SELECT id FROM neon_auth."user" WHERE email = $1`, [email]);
  const userId = user.rows[0]?.id;
  if (userId) {
    await pool.query("DELETE FROM customers WHERE auth_user_id = $1", [userId]);
    await pool.query(`DELETE FROM neon_auth."user" WHERE id = $1`, [userId]);
  }
}

async function run() {
  await cleanup();
  const results: string[] = [];

  for (const path of ["/", "/products", "/cart"]) {
    const response = await fetch(`${baseUrl}${path}`, { redirect: "manual" });
    assert.equal(response.status, 200, `${path} should remain public`);
  }
  const publicProduct = await pool.query<{ slug: string }>(
    "SELECT slug FROM products WHERE active = true ORDER BY created_at LIMIT 1",
  );
  assert.ok(publicProduct.rows[0]?.slug, "An active product is required for the public detail test");
  const publicDetail = await fetch(`${baseUrl}/products/${encodeURIComponent(publicProduct.rows[0].slug)}`);
  assert.equal(publicDetail.status, 200);
  results.push("public browsing and product detail without login: PASS");

  const { useCartStore } = await import("../src/stores/cart-store");
  const cartProductId = randomUUID();
  const cartProduct = {
    id: cartProductId,
    slug: "customer-auth-test-product",
    name: "Customer auth test product",
    description: "A local cart snapshot used by the customer auth test.",
    imageUrl: "/images/products/customer-auth-test.webp",
    pricePaise: 19900,
    packSizeGrams: 70,
    stockQuantity: 10,
  };
  useCartStore.getState().clearCart();
  useCartStore.getState().addItem(cartProduct, 2);
  useCartStore.getState().setQuantity(cartProductId, 4);
  assert.deepEqual(useCartStore.getState().items, [{ productId: cartProductId, quantity: 4, product: cartProduct }]);
  assert.match(browserStorage.get("phoolpop-cart") ?? "", new RegExp(cartProductId));
  const persistedCart = browserStorage.get("phoolpop-cart");
  results.push("guest cart add, update and persistence: PASS");

  const guestCheckout = await fetch(`${baseUrl}/checkout`, { redirect: "manual" });
  assert.equal(guestCheckout.status, 307);
  const loginLocation = new URL(guestCheckout.headers.get("location") ?? "", baseUrl);
  assert.equal(loginLocation.pathname, "/");
  assert.equal(loginLocation.searchParams.get("auth"), "login");
  assert.equal(loginLocation.searchParams.get("next"), "/checkout");
  results.push("guest checkout redirect: PASS");

  assert.equal(signupSchema.safeParse({ name: "Test Customer", email, password: "short", passwordConfirmation: "short" }).success, false);
  results.push("weak password rejected by customer schema: PASS");

  const signup = await authRequest("sign-up/email", { name: "Customer Auth Test", email, password });
  assert.equal(signup.status, 200, `Signup failed: ${await signup.text()}`);
  const signupCookie = cookiesFrom(signup);
  assert.ok(signupCookie);
  const registration = await pool.query(
    `SELECT c.name, c.email FROM public.customers c
     JOIN neon_auth."user" u ON u.id = c.auth_user_id WHERE u.email = $1`,
    [email],
  );
  assert.deepEqual(registration.rows, [{ name: "Customer Auth Test", email }]);
  results.push("valid Managed Auth signup: PASS");

  // Exercise the post-OAuth callback with an authenticated account missing its customer row.
  await pool.query(`DELETE FROM customers WHERE auth_user_id IN (
    SELECT id FROM neon_auth."user" WHERE email = $1)`, [email]);
  const callbackUrl = `${baseUrl}/auth/google/complete?next=/checkout&signup=1`;
  for (let attempt = 0; attempt < 2; attempt++) {
    const callback = await fetch(callbackUrl, { headers: { cookie: signupCookie }, redirect: "manual" });
    assert.equal(callback.status, 307);
    const location = new URL(callback.headers.get("location")!, baseUrl);
    assert.equal(location.pathname, "/checkout");
    assert.equal(location.searchParams.get("welcome"), "signup");
  }
  const provisioned = await pool.query(
    `SELECT c.id FROM customers c JOIN neon_auth."user" u ON c.auth_user_id = u.id WHERE u.email = $1`, [email],
  );
  assert.equal(provisioned.rowCount, 1);
  results.push("Google completion callback provisions one customer across retries: PASS");

  const duplicate = await authRequest("sign-up/email", { name: "Duplicate", email, password });
  assert.notEqual(duplicate.status, 200);
  results.push("duplicate email rejected: PASS");

  const authenticatedCheckout = await fetch(`${baseUrl}/checkout`, { headers: { cookie: signupCookie }, redirect: "manual" });
  assert.equal(authenticatedCheckout.status, 200);
  const account = await fetch(`${baseUrl}/account`, { headers: { cookie: signupCookie }, redirect: "manual" });
  assert.equal(account.status, 200);
  results.push("authenticated checkout and account access: PASS");

  const signout = await authRequest("sign-out", {}, signupCookie);
  assert.equal(signout.status, 200);
  const signedOutCookie = applySetCookies(signupCookie, signout);
  const staleSession = await fetch(`${baseUrl}/api/auth/get-session`, { headers: { cookie: signedOutCookie } });
  const stalePayload = (await staleSession.json()) as unknown;
  assert.ok(stalePayload === null || (typeof stalePayload === "object" && stalePayload !== null && "user" in stalePayload && (stalePayload as { user?: unknown }).user == null));
  results.push("logout clears the browser session: PASS");

  const invalidLogin = await authRequest("sign-in/email", { email, password: `${password}wrong` });
  assert.notEqual(invalidLogin.status, 200);
  results.push("invalid login rejected: PASS");

  const login = await authRequest("sign-in/email", { email, password });
  assert.equal(login.status, 200, `Login failed: ${await login.text()}`);
  const loginCookie = cookiesFrom(login);
  assert.ok(loginCookie);
  const restored = await fetch(`${baseUrl}/api/auth/get-session`, { headers: { cookie: loginCookie } });
  const restoredPayload = (await restored.json()) as { user?: { email?: string } } | null;
  assert.equal(restoredPayload?.user?.email, email);
  assert.equal(browserStorage.get("phoolpop-cart"), persistedCart);
  results.push("valid login and session restoration: PASS");
  results.push("cart survives signup, logout and login: PASS");

  console.log(results.join("\n"));
}

try {
  await run();
} finally {
  await cleanup();
  await pool.end();
}
