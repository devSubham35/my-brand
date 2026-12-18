# Customer authentication

## Customer journey

The storefront, product catalogue, product details, product media, and cart are
public. The Zustand cart remains in browser storage through signup, login, and
logout. Product availability and prices are always revalidated by the server.

`/checkout` is protected before rendering by Neon Auth middleware. A guest is
sent to `/login?next=/checkout`; only allow-listed internal destinations are
accepted after authentication. The checkout API performs its own session check,
so bypassing the page cannot create an order.

## Account routes

- `/login` — email/password and configured Google sign-in
- `/signup` — customer registration; never grants administrator access
- `/forgot-password` and `/reset-password` — Managed Auth password recovery
- `/account` — customer overview
- `/account/orders` — customer-owned order history
- `/account/orders/[reference]` — server-authorized order detail
- `/account/profile` — current Managed Auth profile information

The admin allow-list remains the `admins` database table. A customer signup only
creates a Managed Auth user and cannot create an admin row.

## Data ownership

The forward-only `0010_luxuriant_kate_bishop.sql` migration adds a `customers`
table keyed by the immutable Managed Auth user UUID and a nullable
`orders.customer_id` foreign key. Nullable ownership deliberately preserves
historical guest orders. Every new checkout transaction upserts its authenticated
customer and stores that customer ID on the order. Order authorization compares
the server session user ID with this relationship; it never trusts a browser
customer ID or email address.

## Security controls

- Login, signup, and password-recovery inputs are validated with Zod.
- Passwords require 12–128 characters with upper/lowercase, a number, and a symbol.
- Authentication actions have database-backed rate limits.
- Password-reset responses are generic to reduce account enumeration.
- Checkout, payment initiation, payment verification, confirmation, and account
  order reads perform server-side ownership checks.
- Confirmation tokens remain required for the standalone confirmation view.
- Authentication secrets and database credentials remain server-only.

## Google and email setup

The linked Neon development branch currently exposes Neon shared Google OAuth.
That provider is suitable only for development or pre-production testing. Before
commercial launch, configure the business-owned Google OAuth client in Neon,
including the exact callback URL shown by the Neon Console, approved origins,
and production domain.

Shared development email delivery may be rate-limited. Before production, set a
verified sender domain and custom SMTP provider in Neon Auth, then test password
reset links on the final HTTPS domain.

## Manual checks

1. Add an item while logged out, refresh, sign up, and confirm the cart remains.
2. Open `/checkout` logged out and confirm login returns to checkout.
3. Submit checkout, complete a Razorpay Test Mode payment, and find the order in
   `/account/orders`.
4. Sign in as another customer and confirm the first customer's order URL does
   not disclose order data.
5. Sign out and confirm account and checkout routes require authentication while
   the cart remains available.
