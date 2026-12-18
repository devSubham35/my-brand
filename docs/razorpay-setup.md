# Razorpay setup

This application uses Razorpay Standard Checkout in Test Mode. The server creates
the Razorpay order from the authoritative Neon total, verifies the browser
callback, and independently reconciles signed webhook events.

## 1. Create Test Mode API credentials

1. Sign in to the Razorpay Dashboard and switch **Test Mode** on.
2. Open **Account & Settings > Website and app settings > API Keys**.
3. Generate a Test Mode key pair.
4. Copy the Key ID and Key Secret immediately. Never commit or share the secret.

Create `.env.local` in the project root, or update the existing ignored file:

```env
RAZORPAY_KEY_ID=rzp_test_replace_me
RAZORPAY_KEY_SECRET=replace_me
RAZORPAY_WEBHOOK_SECRET=use_a_different_random_secret
```

The Key ID is returned to the checkout browser only after a token-authorized
payment initiation. The API secret and webhook secret remain server-only.
Restart `yarn dev` after changing environment variables.

## 2. Configure the webhook

1. In Test Mode, open **Account & Settings > Webhooks**.
2. Add an HTTPS webhook URL ending in `/api/webhooks/razorpay`.
3. Enter a new strong webhook secret. It must exactly match
   `RAZORPAY_WEBHOOK_SECRET`; it is not the API Key Secret.
4. Subscribe to:
   - `payment.captured`
   - `payment.failed`
   - `refund.created`
   - `refund.processed`
5. Save and enable the webhook.

The endpoint validates `X-Razorpay-Signature` against the untouched raw request
body and deduplicates the `X-Razorpay-Event-Id` before changing payment state.

## 3. Test webhooks locally with ngrok

Start the application and tunnel its local port:

```bash
yarn dev
ngrok http 3000
```

Use the HTTPS forwarding domain shown by ngrok:

```text
https://YOUR-NGROK-DOMAIN.ngrok-free.app/api/webhooks/razorpay
```

Add that URL as a Test Mode webhook, use the same webhook secret as your local
environment, and send a test event from the Razorpay Dashboard. Keep ngrok and
the development server running while testing. Dashboard webhooks cannot call
`localhost` directly.

## 4. Configure Vercel

In **Vercel > Project > Settings > Environment Variables**, add all three
Razorpay variables for the intended environment. Redeploy after changes. The
production webhook URL is:

```text
https://YOUR-PRODUCTION-DOMAIN/api/webhooks/razorpay
```

Configure separate Test Mode and Live Mode webhooks and secrets. Do not reuse a
local or Test Mode webhook secret in production.

## 5. Switch safely to Live Mode

1. Complete Razorpay account activation and required verification.
2. Generate a new Live Mode Key ID and Key Secret.
3. Create a Live Mode webhook with a new secret and the production HTTPS URL.
4. Add the live credentials to Vercel Production only, then redeploy.
5. Run a low-value controlled transaction and confirm the payment, webhook,
   order, and inventory states before opening checkout to customers.
6. Keep Test Mode credentials in local/preview environments.

Never copy live secrets into source files, browser-exposed variables, logs, or
automated tests. The payment test suite uses an in-process fake gateway and does
not create real Razorpay transactions.
