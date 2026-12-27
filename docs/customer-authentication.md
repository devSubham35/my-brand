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

Email signup and the Google sign-in callback create a customer row keyed by the
Managed Auth user UUID. Migration `0018_customer_on_signup` backfills existing
registrations. The separate `admins` table controls admin access.

## Admin invitations

Apply migrations through `0016_admin_only_codes` with `yarn db:migrate`. Set the following
server variables in the deployment environment or in `.env.local` and restart the app.

- `SITE_URL` is the public HTTPS origin recipients can open. Use localhost only
  for tests on the same machine.
- `SMTP_HOST` and `SMTP_PORT` specify the outgoing mail server. Port 587
  uses STARTTLS by default. Port 465 uses TLS from the start.
- `SMTP_USER` and `SMTP_PASSWORD` are your mail provider's SMTP credentials.
- `ADMIN_INVITE_FROM` defaults to `SMTP_USER`. A display name such as
  `BROS MAKHANA` uses the SMTP login address. If the login is not an email
  address, set this to an approved sender email address.

In **Admin access**, choose **Add admin**, review the address and send the invitation.
The single-use link expires after 24 hours. Resending replaces the link and revoking
disables it. If delivery fails, check the sender configuration and use **Send again**.
An invitation alone does not activate access.

All invitees set a separate admin password at `/admin/invitation`. Admin sign-in,
recovery codes and logout are independent of Neon Auth and customer sessions.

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
