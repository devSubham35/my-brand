# Private admin dashboard

The administration area is available at `/admin`. Every protected page, Server
Action, and admin API re-checks both the Neon Managed Auth session and an active
row in `admins`. A normal Managed Auth user has no store permissions.

## Initial administrator setup

There is no public administrator registration page or endpoint. Run the local
bootstrap command from a trusted terminal with database and Neon Auth access:

```bash
yarn admin:bootstrap --email owner@example.com
```

If that email is not already a Neon Auth user, the command prompts for a new
12-character-or-longer password without echoing it. In a non-interactive CI
terminal, provide `ADMIN_BOOTSTRAP_PASSWORD` for that one command only; do not
save it in `.env.local` or commit it. The password is held by Managed Auth. The
application `admins` row stores only the Auth user UUID, normalized email and
active flag.

After bootstrap, open `/admin/login` and sign in. To revoke access without
deleting identity history, set the administrator's `active` flag to false.

## Authorization model

- Managed Auth owns credentials, sessions and password hashing.
- The application maps the session user UUID to `admins.auth_user_id`.
- Page protection redirects unauthorized visitors to `/admin/login`.
- Server Actions and admin APIs independently reject missing or non-admin
  sessions, even when called directly.
- Admin mutation throttles are stored in PostgreSQL.
- Audit records never contain passwords, session tokens, API keys or payment
  credentials.

## Dashboard

`/admin/dashboard` provides 7, 30 and 90-day database aggregations for verified
revenue, order trends and product performance. Revenue subtracts processed
refund amounts and never uses webhook event counts. Recent order, payment and
refund activity is displayed without N+1 queries.

## Products and images

Use `/admin/products` to search, filter, create, edit and archive products.
Historical products are never deleted. Selling prices are integer paise;
compare-at prices cannot be lower than selling prices. Existing product stock
must be changed through Inventory.

Uploaded JPG, PNG and WebP files are limited to 5 MB, receive UUID object names,
and stay in the private Neon `uploads` bucket. PostgreSQL stores the object key.
The storefront reads an authenticated server-side download and returns the
image through `/api/product-images/[imageId]`; storage credentials never reach
the browser. A primary image cannot be removed until another primary is chosen.

## Inventory

`/admin/inventory` displays physical, actively reserved and available stock.
Adjustments lock the product row inside a transaction, cannot make stock
negative or reduce it below active reservations, and create an immutable
movement plus audit record.

## Orders

`/admin/orders` supports search, filters, sorting and pagination. Details show
customer delivery data, immutable item snapshots, totals, reservations,
payments, refunds and fulfilment history. Allowed manual transitions are:

```text
confirmed -> processing -> packed -> shipped -> delivered
confirmed/processing/packed -> cancelled
```

Only a paid order can enter fulfilment. Admin actions cannot mark payments paid,
override Razorpay verification or rewrite historical item prices.

## Payments and refunds

`/admin/payments` is read-only. It displays identifiers, signature verification,
provider status, review holds and refunded amounts.

`/admin/refunds` supports confirmed partial or full refund requests. The server
locks the payment, calculates the remaining refundable balance, stores a hashed
idempotency key, calls the official Razorpay SDK and then reconciles
`refund.created` and `refund.processed` webhooks. Clicking the button never
marks a refund completed by itself.

## Store settings

`/admin/settings` manages store contacts, support details, shipping rates,
free-shipping threshold, low-stock threshold and the announcement. New checkout
orders read shipping settings server-side. Existing order totals remain
unchanged.

## Audit logging

Product changes, inventory adjustments, fulfilment updates, refund initiation
and settings updates create append-only `admin_audit_logs` rows containing the
administrator, action, entity and sanitized before/after metadata. The latest
records are visible read-only on the Settings page.

## Verification

```bash
yarn lint
yarn typecheck
yarn build
yarn test:checkout
yarn test:payments
yarn test:admin
```
