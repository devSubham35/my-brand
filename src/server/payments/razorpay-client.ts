import Razorpay from "razorpay";
import { z } from "zod";

const razorpayEnvironmentSchema = z.object({
  RAZORPAY_KEY_ID: z.string().min(8),
  RAZORPAY_KEY_SECRET: z.string().min(8),
});

const razorpayWebhookEnvironmentSchema = z.object({
  RAZORPAY_WEBHOOK_SECRET: z.string().min(8),
});

const razorpayOrderSchema = z.object({
  id: z.string().startsWith("order_"),
  amount: z.coerce.number().int().positive(),
  currency: z.literal("INR"),
  status: z.string(),
});

const razorpayPaymentSchema = z.object({
  id: z.string().startsWith("pay_"),
  order_id: z.string().startsWith("order_"),
  amount: z.coerce.number().int().positive(),
  currency: z.literal("INR"),
  status: z.string(),
  method: z.string().optional(),
  captured: z.boolean().optional(),
  amount_refunded: z.coerce.number().int().nonnegative().optional(),
});

const razorpayRefundSchema = z.object({
  id: z.string().startsWith("rfnd_"),
  payment_id: z.string().startsWith("pay_"),
  amount: z.coerce.number().int().positive(),
  currency: z.literal("INR"),
  status: z.enum(["pending", "processed", "failed"]),
});

export type RazorpayOrder = z.infer<typeof razorpayOrderSchema>;
export type RazorpayPayment = z.infer<typeof razorpayPaymentSchema>;
export type RazorpayRefund = z.infer<typeof razorpayRefundSchema>;

export type CreateRazorpayOrderInput = {
  amount: number;
  receipt: string;
  notes: Record<string, string>;
};

export interface RazorpayGateway {
  findOrderByReceipt(receipt: string): Promise<RazorpayOrder | undefined>;
  createOrder(input: CreateRazorpayOrderInput): Promise<RazorpayOrder>;
  fetchPayment(paymentId: string): Promise<RazorpayPayment>;
}

export function getRazorpayEnvironment() {
  return razorpayEnvironmentSchema.parse(process.env);
}

export function getRazorpayWebhookEnvironment() {
  return razorpayWebhookEnvironmentSchema.parse(process.env);
}

export class RazorpaySdkGateway implements RazorpayGateway {
  private readonly client: Razorpay;

  constructor(keyId: string, keySecret: string) {
    this.client = new Razorpay({ key_id: keyId, key_secret: keySecret });
  }

  async findOrderByReceipt(receipt: string) {
    const orders = await this.client.orders.all({ receipt, count: 100 });
    const match = orders.items.find(order => order.receipt === receipt);
    return match ? razorpayOrderSchema.parse(match) : undefined;
  }

  async createOrder(input: CreateRazorpayOrderInput): Promise<RazorpayOrder> {
    const payload: unknown = await this.client.orders.create({
      amount: input.amount,
      currency: "INR",
      receipt: input.receipt,
      notes: input.notes,
    });
    return razorpayOrderSchema.parse(payload);
  }

  async fetchPayment(paymentId: string): Promise<RazorpayPayment> {
    const payload: unknown = await this.client.payments.fetch(paymentId);
    return razorpayPaymentSchema.parse(payload);
  }
}

export function createRazorpayGateway(): RazorpayGateway {
  const environment = getRazorpayEnvironment();
  return new RazorpaySdkGateway(
    environment.RAZORPAY_KEY_ID,
    environment.RAZORPAY_KEY_SECRET,
  );
}

export async function createRazorpayRefund(
  paymentId: string,
  amount: number,
  receipt: string,
  notes: Record<string, string>,
): Promise<RazorpayRefund> {
  const environment = getRazorpayEnvironment();
  const client = new Razorpay({
    key_id: environment.RAZORPAY_KEY_ID,
    key_secret: environment.RAZORPAY_KEY_SECRET,
  });
  const payload: unknown = await client.payments.refund(paymentId, {
    amount,
    receipt,
    notes,
  });
  return razorpayRefundSchema.parse(payload);
}
