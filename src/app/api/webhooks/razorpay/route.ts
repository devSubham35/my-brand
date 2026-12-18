import { z } from "zod";

import {
  createWebhookSignature,
  processVerifiedRazorpayWebhook,
  secureSignatureMatches,
} from "@/server/payments/payment-service";
import { getRazorpayWebhookEnvironment } from "@/server/payments/razorpay-client";

export const runtime = "nodejs";

const eventIdSchema = z.string().trim().min(1).max(128);

export async function POST(request: Request) {
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  const eventIdResult = eventIdSchema.safeParse(
    request.headers.get("x-razorpay-event-id"),
  );

  try {
    const { RAZORPAY_WEBHOOK_SECRET } = getRazorpayWebhookEnvironment();
    const expected = createWebhookSignature(rawBody, RAZORPAY_WEBHOOK_SECRET);
    if (!eventIdResult.success || !secureSignatureMatches(expected, signature)) {
      return Response.json(
        { code: "invalid_webhook_signature" },
        { status: 400 },
      );
    }

    let payload: unknown;
    try {
      payload = JSON.parse(rawBody) as unknown;
    } catch {
      return Response.json({ code: "invalid_json" }, { status: 400 });
    }
    const result = await processVerifiedRazorpayWebhook(
      rawBody,
      eventIdResult.data,
      payload,
    );
    return Response.json({ received: true, ...result });
  } catch (error: unknown) {
    console.error(
      "Razorpay webhook processing failed",
      error instanceof Error ? error.name : "UnknownError",
    );
    return Response.json(
      { code: "webhook_processing_failed" },
      { status: 500 },
    );
  }
}
