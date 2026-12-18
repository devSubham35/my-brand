# Production release checklist

Audit date: 17 December 2026 (Asia/Kolkata)

Release decision: **BLOCKED**

The application build and automated integration suites can pass without proving
that Razorpay delivered a real Test Mode event. Production deployment and
Razorpay Live Mode must remain blocked until every mandatory Razorpay row below
is marked PASS with Dashboard evidence.

Status meanings:

- **PASS**: verified by source inspection or an executed check.
- **FAIL**: a required control is absent or failed.
- **BLOCKED**: owner/provider action is required before verification.
- **NOT TESTED**: no reliable runtime evidence was collected.

## Automated verification

These checks are separate from real provider validation.

| Check | Status | Evidence | Remaining action | Owner action required |
| --- | --- | --- | --- | --- |
| ESLint | PASS | `yarn lint` completed with exit 0 | Repeat on release revision | No |
| Strict TypeScript | PASS | `yarn typecheck` completed with exit 0 | Repeat on release revision | No |
| Production build | PASS | `yarn build` completed with exit 0 and emitted all expected routes | Repeat on release revision | No |
| Checkout integration suite | PASS | `yarn test:checkout`: 10/10 scenarios | Repeat on release revision | No |
| Payment integration suite | PASS | `yarn test:payments`: 17/17 fake-gateway/signed-fixture scenarios | Do not treat as Razorpay delivery proof | No |
| Admin integration suite | PASS | `yarn test:admin`: 13/13 groups | Repeat on release revision | No |
| Neon service verification | PASS | Postgres, Auth, private Storage, Function, auth proxy and storage round trip passed | Repeat against Preview/Production configuration | Yes |
| Production dependency audit | PASS | `yarn audit --groups dependencies` reported 0 findings | Repeat before each release | No |
| Development tooling audit | FAIL | Full audit reports GHSA-67mh-4wv8-2f99 in nested `@esbuild-kit/core-utils > esbuild@0.18.20`; the vulnerable esbuild development server is not invoked by this app | Track an upstream Drizzle Kit dependency refresh; do not force a cross-major resolution without compatibility evidence | No |

## Mandatory Razorpay Test Mode gate

Use the Test Mode endpoint
`https://YOUR-NGROK-OR-PREVIEW-HOST/api/webhooks/razorpay`. Store the same
separate secret in Razorpay and `RAZORPAY_WEBHOOK_SECRET`; never use the API key
secret as the webhook secret.

| Gate | Status | Evidence required | Remaining action | Owner action required |
| --- | --- | --- | --- | --- |
| Subscribe to `payment.captured` | BLOCKED | Razorpay Test Mode webhook configuration | Enable event | Yes |
| Subscribe to `payment.failed` | BLOCKED | Razorpay Test Mode webhook configuration | Enable event | Yes |
| Subscribe to `refund.created` | BLOCKED | Razorpay Test Mode webhook configuration | Enable event | Yes |
| Subscribe to `refund.processed` | BLOCKED | Razorpay Test Mode webhook configuration | Enable event | Yes |
| Exact webhook secret match | BLOCKED | Signed Dashboard test returns HTTP 200 | Copy one strong secret to Dashboard and deployment environment, then redeploy/restart | Yes |
| Successful Test Mode payment | BLOCKED | Razorpay payment ID, Neon payment=`paid`, eligible order=`confirmed` | Complete one browser payment | Yes |
| Failed Test Mode payment | BLOCKED | Dashboard event and Neon payment=`failed`; order not confirmed | Use a Razorpay failed-payment test case; closing the popup is not sufficient | Yes |
| Duplicate delivery | BLOCKED | Same event ID returns HTTP 200 without a second state transition | Retry the same Dashboard event and inspect the event table | Yes |
| Delayed webhook | BLOCKED | Delayed captured event reconciles exactly once | Retry after browser callback or temporarily delay delivery | Yes |
| Payment after reservation expiry | BLOCKED | Order stays unconfirmed; payment is held for refund review | Open Checkout before expiry, pay after 15 minutes, inspect order/payment | Yes |
| Refund delivery | BLOCKED | `refund.created` then `refund.processed` update the same refund/payment | Issue a Test Mode refund and inspect both events | Yes |
| Dashboard delivery status | BLOCKED | Razorpay Dashboard shows HTTP 200 for all required deliveries | Save screenshots/event IDs without secrets | Yes |

## Admin release validation

| Item | Status | Evidence | Remaining action | Owner action required |
| --- | --- | --- | --- | --- |
| No public admin registration | PASS | Admin access requires an active application mapping; bootstrap is a local script | Preserve this model | No |
| Initial bootstrap implementation | PASS | `yarn admin:bootstrap --email ...` uses Managed Auth and stores no password in application tables | Run once with the real owner email | Yes |
| Real admin login and logout | BLOCKED | No production administrator/browser session was supplied during this audit | Bootstrap owner and test login, reload, logout and session expiry | Yes |
| Protected pages | PASS | Every protected page and its layout require an active mapping before data access; all ten signed-out routes returned 307 with no child query errors | Repeat against Preview deployment | Yes |
| Admin APIs | PASS | APIs require a session, active admin mapping and same-origin mutation | Repeat an unauthorized direct request in Preview | Yes |
| Customer privilege isolation | PASS | Auth users without an active admin row receive no administrator identity | Preserve regression test | No |
| Product/order/inventory/refund operations | PASS | Database-backed automated admin suite covers the operations | Perform a human Preview smoke test | Yes |

## Security review

| Control | Status | Evidence | Remaining action | Owner action required |
| --- | --- | --- | --- | --- |
| Server-only secrets | PASS | No private credential uses a `NEXT_PUBLIC_` name; client code receives only the Razorpay key ID | Configure secrets only in Vercel settings | Yes |
| Environment files ignored | PASS | `.gitignore` excludes `.env*` except the example | Recheck before first commit | No |
| Server-side admin authorization | PASS | Pages, Server Actions and admin APIs resolve Managed Auth plus `admins` mapping | None | No |
| Payment signatures | PASS | Callback uses HMAC and a timing-safe comparison, then fetches authoritative provider data | Complete live Test Mode gate | Yes |
| Webhook signatures | PASS | Signature is computed over untouched raw text using the separate webhook secret | Complete live Test Mode gate | Yes |
| Webhook replay control | PASS | Event identifiers are uniquely inserted before transactional processing | Confirm with real duplicate delivery | Yes |
| Checkout/payment rate limiting | PASS | Hashed client/action keys are atomically counted in PostgreSQL | Configure Vercel WAF/spend alerts for volumetric abuse | Yes |
| Input validation | PASS | Zod validates checkout, payment, webhook, admin and route inputs | Maintain regression tests | No |
| SQL injection controls | PASS | Queries use parameter values; controlled sort behavior does not interpolate user input | Continue parameterized access | No |
| Product upload content | PASS | Size, declared MIME type and JPEG/PNG/WebP magic bytes must agree | Consider malware scanning if third parties gain upload access | No |
| Private image storage | PASS | Private Neon bucket keys stay server-side; public delivery checks active products | Monitor storage errors and egress | Yes |
| CSRF defense | PASS | Next Server Actions use framework origin checks; admin upload/delete APIs require same origin | Verify custom proxy host headers if a proxy is introduced | No |
| Sensitive logging | PASS | Payment/webhook/admin API logs expose error names, not credentials | Configure retention and access controls | Yes |
| Health information exposure | PASS | Public health failures now return generic service labels | Restrict endpoint with monitoring authentication if richer detail is needed | No |
| HTTP security headers | PASS | CSP, frame denial, nosniff, HSTS, referrer and permissions policies configured | Validate headers and Razorpay popup in Preview | Yes |
| Dependency vulnerabilities | PASS | Production Yarn audit returned zero advisories; one non-runtime Drizzle tooling advisory is separately tracked above | Repeat before release | No |
| Managed Auth production configuration | BLOCKED | Source cannot prove trusted production domain, cookie behavior or provider settings | Add production domain and verify session cookie flags in browser | Yes |

No confirmed Critical or High application vulnerability was identified in the
reviewed repository. Real deployment configuration remains outside static source
evidence.

## Storefront QA

| Flow | Status | Evidence | Remaining action | Owner action required |
| --- | --- | --- | --- | --- |
| Homepage/product list/product detail | NOT TESTED | Routes and server loading/error/empty states exist | Browser-test against production-like data | Yes |
| Product gallery | PASS | Database gallery is rendered with keyboard-accessible selection and a legacy-image fallback | Visual smoke test | Yes |
| Broken product image | PASS | Shared storefront image component shows an accessible fallback | Temporarily use an invalid URL in Preview and confirm layout | Yes |
| Cart and quantity controls | NOT TESTED | Client validation and server refresh exist | Test empty, unavailable, maximum and out-of-stock states | Yes |
| Checkout and confirmation | NOT TESTED | Automated suite is separate from browser QA | Test validation, loading, private confirmation link and expired order | Yes |
| Razorpay popup | BLOCKED | Requires Razorpay Test Mode browser interaction | Complete mandatory gate | Yes |
| Responsive navigation | NOT TESTED | Responsive implementation exists | Test 360px mobile, 768px tablet and 1440px desktop | Yes |
| Keyboard and screen-reader basics | NOT TESTED | Labels and button names exist in source | Run keyboard pass and browser accessibility audit | Yes |

## SEO and performance

| Item | Status | Evidence | Remaining action | Owner action required |
| --- | --- | --- | --- | --- |
| Titles and descriptions | PASS | Root, listing, product, cart, checkout and confirmation metadata defined | Review marketing copy | Yes |
| Canonical URLs | PASS | Home, listing and product canonicals use `SITE_URL` | Set production `SITE_URL` to the custom HTTPS origin | Yes |
| Open Graph/Twitter metadata | PASS | Default share image and product-specific share metadata present | Run social-card validators after deployment | Yes |
| Sitemap and robots | PASS | Dynamic product sitemap and protected/private route exclusions implemented | Verify output on production domain | Yes |
| Product structured data | PASS | Server-rendered Product/Offer JSON-LD uses authoritative price and availability | Validate using a structured-data tester | Yes |
| Image optimization | PASS | Storefront uses Next Image; storage delivery supplies cache and nosniff headers | Measure actual image dimensions/LCP in Preview | Yes |
| Font optimization | PASS | Fonts use `next/font` | None | No |
| Core Web Vitals/performance | NOT TESTED | No production field or Lighthouse evidence | Run mobile Lighthouse and enable Vercel Web Analytics/Speed Insights if desired | Yes |

## Business compliance readiness

This is an operational checklist, not a legal opinion or statement of
compliance. Obtain advice applicable to the business, product category, claims,
state and sales model. FSSAI rules require mandatory package information to be
available to e-commerce customers before sale, subject to specified date/batch
exceptions.

| Requirement | Status | Evidence | Remaining action | Owner action required |
| --- | --- | --- | --- | --- |
| FSSAI registration/licence | BLOCKED | No verified licence supplied | Determine registration/licence category; display valid number where required | Yes |
| Principal display panel | BLOCKED | Storefront photos are not verified label images | Upload legible front/back packaging imagery | Yes |
| Food name and veg/non-veg mark | BLOCKED | Not represented as verified regulatory label data | Confirm and print/display declarations | Yes |
| Ingredient and allergen/additive declarations | BLOCKED | Ingredients exist but are not legally verified | Approve exact formulation and allergen/additive declarations | Yes |
| Nutrition declaration | BLOCKED | Optional product nutrition exists but values are unverified | Obtain approved per-serving/per-100g values and required format | Yes |
| Net quantity | BLOCKED | Pack grams appear in UI but label compliance is unverified | Confirm Legal Metrology presentation | Yes |
| Batch/lot and date marking | BLOCKED | Operational batch/date process not supplied | Define traceability, manufacturing/packing and best-before/use-by process | Yes |
| MRP inclusive of taxes | BLOCKED | Selling price exists; package MRP declaration not verified | Approve package and online MRP display | Yes |
| Manufacturer/packer/marketer details | BLOCKED | No verified legal entity/address supplied | Add required name and complete address | Yes |
| Customer support/contact details | BLOCKED | Example contact details were removed; the public Contact page clearly marks missing owner inputs | Supply monitored email/phone/address and grievance contact if applicable | Yes |
| Shipping policy | BLOCKED | Public draft exists at `/shipping-policy` with unknown terms marked as owner inputs | Approve service areas, charges and evidence-backed timelines; obtain appropriate review | Yes |
| Cancellation/refund policy | BLOCKED | Public draft exists at `/returns-refunds` without a refund guarantee | Approve eligibility, evidence, reporting and processing terms; align with food safety and Razorpay operations | Yes |
| Privacy policy | BLOCKED | Public draft exists at `/privacy` and identifies missing controller, retention and request details | Approve entity, provider, retention, rights and marketing disclosures | Yes |
| Terms and conditions | BLOCKED | Public draft exists at `/terms` with entity, jurisdiction and liability placeholders | Obtain owner/legal approval and replace every placeholder | Yes |
| Claims and advertising | BLOCKED | Unverified testimonials and process/health claims were removed; concept imagery and remaining copy still require final review | Verify every claim and use final approved pack photography | Yes |

Primary reference: [FSSAI Labelling and Display Regulations](https://fssai.gov.in/docs/food-law/regulations/Comp_Labelling_Display_Version_IX_04_12_2026.pdf).

## Vercel and production operations

| Item | Status | Evidence | Remaining action | Owner action required |
| --- | --- | --- | --- | --- |
| Production environment variables | BLOCKED | Local variables exist; Vercel values are not observable from source | Add the checklist below to Production only and redeploy | Yes |
| Custom domain and DNS | BLOCKED | No production domain supplied | Attach domain, verify DNS and set primary redirect | Yes |
| HTTPS | BLOCKED | HSTS is configured, but deployed certificate is unverified | Verify certificate chain and HTTP-to-HTTPS redirect | Yes |
| Production Neon branch | BLOCKED | Local config points to Neon production, but Vercel mapping is unverified | Use production pooled URL for app and direct URL only for migrations | Yes |
| Function/database region | BLOCKED | Neon is in AWS us-east-2; Vercel runtime placement is unverified | Select the nearest supported Vercel region and measure latency | Yes |
| Production Razorpay webhook | BLOCKED | Production domain and live gate are incomplete | Configure `https://DOMAIN/api/webhooks/razorpay` separately for Test and Live | Yes |
| Error monitoring | BLOCKED | No external alert destination is configured | Enable Vercel logs/alerts or connect an approved monitoring provider; redact PII | Yes |
| Backups and recovery | BLOCKED | Neon restore capability exists; business RPO/RTO and restore drill are undefined | Set RPO/RTO, retention plan, encrypted `pg_dump` schedule and quarterly restore drill | Yes |
| Incident/rollback plan | BLOCKED | No owner/on-call or rollback record supplied | Record contacts, Vercel rollback steps, Neon restore decision and payment incident procedure | Yes |

Required Vercel Production variables:

```text
SITE_URL
DATABASE_URL
DATABASE_URL_UNPOOLED
NEON_BRANCH
NEON_BRANCH_ID
NEON_FUNCTION_HOST_SUFFIX
NEON_AUTH_BASE_URL
NEON_AUTH_JWKS_URL
NEON_AUTH_COOKIE_SECRET
AWS_ACCESS_KEY_ID
AWS_SECRET_ACCESS_KEY
AWS_ENDPOINT_URL_S3
AWS_REGION
RAZORPAY_KEY_ID
RAZORPAY_KEY_SECRET
RAZORPAY_WEBHOOK_SECRET
```

Use separate Preview/Test values. Never prefix database, AWS, Auth cookie,
Razorpay secret or webhook secret variables with `NEXT_PUBLIC_`. Environment
changes require a new deployment.

## PostgreSQL SSL

| Item | Status | Evidence | Remaining action | Owner action required |
| --- | --- | --- | --- | --- |
| Pooled runtime URL | PASS | `DATABASE_URL` uses the Neon pooler | Keep for Vercel application traffic | No |
| Direct migration URL | PASS | Drizzle uses `DATABASE_URL_UNPOOLED` | Keep for migrations and backup tools | No |
| Explicit server verification | PASS | Code normalizes legacy `require`/`prefer`/`verify-ca` to `sslmode=verify-full` | Use Neon CA-valid hostnames; do not enable libpq-compatible weak `require` semantics | No |
| Final connection test | PASS | Checkout, payment, admin and Neon verification connected successfully without the prior SSL warning | Repeat after production variables are installed | Yes |

## Git and release management

| Item | Status | Evidence | Remaining action | Owner action required |
| --- | --- | --- | --- | --- |
| Git metadata | FAIL | `.git` is absent | Initialize only after reviewing ignored files | Yes |
| Secret ignore rules | PASS | `.env*`, `.neon`, `.vercel` and PEM files are ignored | Confirm with `git status --ignored` before first commit | No |
| Lockfile | PASS | `yarn.lock` exists | Commit it with the first reviewed snapshot | No |

Safe initialization, when the owner is ready:

```bash
git init
git status --short --ignored
git add .gitignore .env.example
git diff --cached --check
# Review the staged list, then add application files. Never add .env.local.
```

Do not run `git add .` until the ignored-file output has been reviewed. Create
the first commit only after confirming that no connection string, API key,
webhook secret, auth secret or customer data is staged.

## Final release gate

Production deployment remains **BLOCKED** until all mandatory Razorpay Test
Mode rows are PASS, business policy/contact placeholders are resolved, Vercel
Production secrets/domain/HTTPS are verified, and the final automated commands
pass on the exact release revision.
