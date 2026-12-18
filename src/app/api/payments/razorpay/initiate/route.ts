import { paymentInitiationRequestSchema } from "@/lib/payment-contract";
import {
  enforcePaymentRateLimit,
  PaymentError,
  initiateRazorpayPayment,
} from "@/server/payments/payment-service";
import {
  createRazorpayGateway,
  getRazorpayEnvironment,
} from "@/server/payments/razorpay-client";
import { customerOwnsOrder } from "@/server/customer/account-service";
import { CustomerAuthorizationError, requireCustomer } from "@/server/customer/auth";

export const runtime = "nodejs";

function getClientAddress(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return request.headers.get("x-real-ip") ?? forwarded ?? "unknown";
}

export async function POST(request: Request) {
  try {
    const customer = await requireCustomer();
    await enforcePaymentRateLimit(getClientAddress(request), "initiate", 10);
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return Response.json(
        { code: "invalid_json", message: "The payment request is not valid JSON." },
        { status: 400 },
      );
    }
    const parsed = paymentInitiationRequestSchema.safeParse(body);
    if (!parsed.success) {
      return Response.json(
        { code: "validation_error", message: "Invalid payment request." },
        { status: 400 },
      );
    }
    if (!(await customerOwnsOrder(customer.authUserId, parsed.data.orderReference))) {
      return Response.json({ code: "order_not_found", message: "Order not found." }, { status: 404 });
    }
    const environment = getRazorpayEnvironment();
    const response = await initiateRazorpayPayment(
      parsed.data.orderReference,
      parsed.data.confirmationToken,
      createRazorpayGateway(),
      environment.RAZORPAY_KEY_ID,
    );
    return Response.json(response);
  } catch (error: unknown) {
    if (error instanceof CustomerAuthorizationError) {
      return Response.json({ code: "authentication_required", message: "Sign in to pay for this order." }, { status: 401 });
    }
    if (error instanceof PaymentError) {
      return Response.json(
        { code: error.code, message: error.message },
        {
          status: error.status,
          headers: error.status === 429 ? { "Retry-After": "900" } : undefined,
        },
      );
    }
    console.error(
      "Razorpay initiation failed",
      error instanceof Error ? error.name : "UnknownError",
    );
    return Response.json(
      { code: "payment_initialization_failed", message: "Payment could not be initialized." },
      { status: 500 },
    );
  }
}
