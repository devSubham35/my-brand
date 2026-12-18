import { z } from "zod";

const orderReferenceSchema = z.string().trim().min(10).max(64);
const confirmationTokenSchema = z.string().trim().min(32).max(128);
const razorpayOrderIdSchema = z.string().regex(/^order_[A-Za-z0-9]+$/).max(64);
const razorpayPaymentIdSchema = z.string().regex(/^pay_[A-Za-z0-9]+$/).max(64);

export const paymentInitiationRequestSchema = z.object({
  orderReference: orderReferenceSchema,
  confirmationToken: confirmationTokenSchema,
});

export const paymentInitiationResponseSchema = z.object({
  keyId: z.string().min(1),
  razorpayOrderId: razorpayOrderIdSchema,
  orderReference: orderReferenceSchema,
  amountPaise: z.int().positive(),
  currency: z.literal("INR"),
  customer: z.object({
    name: z.string().min(1),
    email: z.email(),
    contact: z.string().min(10),
  }),
});

export const paymentVerificationRequestSchema = z.object({
  orderReference: orderReferenceSchema,
  confirmationToken: confirmationTokenSchema,
  razorpayOrderId: razorpayOrderIdSchema,
  razorpayPaymentId: razorpayPaymentIdSchema,
  razorpaySignature: z.string().regex(/^[a-f0-9]{64}$/i),
});

export const paymentVerificationResponseSchema = z.object({
  outcome: z.enum(["confirmed", "already_confirmed", "review_required"]),
  orderStatus: z.string().min(1),
  paymentStatus: z.string().min(1),
});

export type PaymentInitiationRequest = z.infer<typeof paymentInitiationRequestSchema>;
export type PaymentInitiationResponse = z.infer<typeof paymentInitiationResponseSchema>;
export type PaymentVerificationRequest = z.infer<typeof paymentVerificationRequestSchema>;
export type PaymentVerificationResponse = z.infer<typeof paymentVerificationResponseSchema>;
