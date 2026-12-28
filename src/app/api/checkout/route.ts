import { after } from "next/server";
import { trustedClientAddress } from "@/lib/auth/client-address";
import { z } from "zod";

import {
  checkoutRequestSchema,
  checkoutResponseSchema,
} from "@/lib/checkout-contract";
import {
  CheckoutError,
  createCheckoutOrder,
  releaseExpiredReservations,
  enforceCheckoutRateLimit,
} from "@/server/checkout/order-service";
import { CustomerAuthorizationError, requireCustomer } from "@/server/customer/auth";

export const runtime = "nodejs";

const idempotencyKeySchema = z.uuid();

export async function POST(request: Request) {
  try {
    const customer = await requireCustomer();
    await enforceCheckoutRateLimit(`account:${customer.authUserId}`);
    const address = trustedClientAddress(request.headers);
    if (address) await enforceCheckoutRateLimit(address);

    const idempotencyResult = idempotencyKeySchema.safeParse(
      request.headers.get("idempotency-key"),
    );
    if (!idempotencyResult.success) {
      return Response.json(
        { code: "invalid_idempotency_key", message: "A valid idempotency key is required." },
        { status: 400 },
      );
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json(
        { code: "invalid_json", message: "The checkout request is not valid JSON." },
        { status: 400 },
      );
    }

    const parsed = checkoutRequestSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        {
          code: "validation_error",
          message: "Please correct the checkout details and try again.",
          issues: z.treeifyError(parsed.error),
        },
        { status: 400 },
      );
    }

    const order = await createCheckoutOrder(
      parsed.data,
      idempotencyResult.data,
      customer,
    );
    after(async () => { await releaseExpiredReservations(); });
    return Response.json(checkoutResponseSchema.parse(order), {
      status: order.idempotent ? 200 : 201,
    });
  } catch (error: unknown) {
    if (error instanceof CustomerAuthorizationError) {
      return Response.json(
        { code: "authentication_required", message: "Sign in before checkout." },
        { status: 401 },
      );
    }
    if (error instanceof CheckoutError) {
      return Response.json(
        { code: error.code, message: error.message },
        {
          status: error.status,
          headers: error.status === 429 ? { "Retry-After": "900" } : undefined,
        },
      );
    }
    console.error("Checkout order creation failed", error);
    return Response.json(
      {
        code: "checkout_failed",
        message: "We could not create your order. No payment was taken. Please try again.",
      },
      { status: 500 },
    );
  }
}
