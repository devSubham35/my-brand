# BROS MAKHANA Store

Bold Lime Premium e-commerce storefront built with Next.js 16, React 19,
TypeScript, Tailwind CSS v4, and shadcn/ui conventions.

## Local development

```bash
yarn
yarn dev
```

Open [http://localhost:3000](http://localhost:3000).

`/api/neon/health` reports application liveness. Set a server-only `HEALTH_CHECK_TOKEN` on both the application and the machine running `yarn verify:neon`. The script uses that bearer token with `/api/neon/health?ready` to check Postgres, Managed Auth, storage and functions.

Vercel supplies the client address for IP rate limits. For self-hosted deployments, set `TRUSTED_CLIENT_IP_HEADER` to a single-IP header overwritten by your reverse proxy and restrict origin access to that proxy.

## Quality checks

```bash
yarn lint
yarn typecheck
yarn build
yarn test:auth
yarn test:checkout
yarn test:payments
yarn test:admin
```

## Neon and database

The project is linked to Neon through the git-ignored `.neon` file. The
version-controlled `neon.ts` declares Managed Auth, the private `uploads`
bucket, and the `hello` function. Drizzle schema and migrations remain in the
repository.

```bash
neon config plan
neon deploy
yarn db:generate
yarn db:migrate
yarn db:seed
yarn verify:neon # run while the built app is listening on localhost:3000
```

Use the pooled `DATABASE_URL` for application traffic and the direct
`DATABASE_URL_UNPOOLED` for migrations.

## Storefront routes

- `/` — homepage, featured products, brand story and launch principles
- `/products` — live Neon product catalog
- `/products/[slug]` — product details, ingredients, nutrition and add to cart
- `/cart` — persisted cart with server-refreshed prices and stock
- `/login`, `/signup`, `/forgot-password` — Neon Managed Auth customer access
- `/account` — authenticated profile and customer-owned order history
- `/checkout` — authenticated address collection and transactional order creation
- `/orders/[reference]/confirmation` — token-protected payment and order status

The cart persists product IDs and validated quantities only. Checkout reads
prices and stock from Neon, reserves inventory for 15 minutes, and never trusts
client totals.

Customer authentication keeps product browsing and the persisted guest cart
public. Checkout is protected both before rendering and again in its API. New
orders are linked to the Managed Auth user through the local `customers` table;
historical guest orders remain unassigned. See
[`docs/customer-authentication.md`](docs/customer-authentication.md).

## Razorpay Test Mode

Create Test Mode API keys and configure these server/runtime variables:

```bash
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...
```

The key secret and webhook secret must remain server-side and must be different
credentials. Configure the Dashboard webhook URL as
`https://<your-test-domain>/api/webhooks/razorpay` and subscribe to
`payment.captured`, `payment.failed`, `refund.created`, and `refund.processed`.

Razorpay cannot deliver webhooks to localhost. Use a controlled public HTTPS
test deployment for Dashboard webhook delivery. Local payment tests use a
fake provider adapter and never use real credentials.

See [`docs/razorpay-setup.md`](docs/razorpay-setup.md) for local tunnel,
Dashboard, Vercel, and Live Mode setup.
