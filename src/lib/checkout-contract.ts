import { z } from "zod";

const trimmedText = (minimum: number, maximum: number) =>
  z.string().trim().min(minimum).max(maximum);

export const checkoutDetailsSchema = z.object({
  fullName: trimmedText(2, 100),
  email: z.string().trim().toLowerCase().email().max(254),
  phone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  postalCode: z
    .string()
    .trim()
    .regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit PIN code"),
  state: trimmedText(2, 80),
  city: trimmedText(2, 80),
  address: trimmedText(8, 300),
  landmark: z.string().trim().max(120).optional(),
});

export const checkoutItemSchema = z.object({
  productId: z.uuid(),
  quantity: z.int().min(1).max(10),
});

export const checkoutRequestSchema = checkoutDetailsSchema
  .extend({
    items: z.array(checkoutItemSchema).min(1).max(20),
  })
  .superRefine(({ items }, context) => {
    const productIds = new Set<string>();
    for (const [index, item] of items.entries()) {
      if (productIds.has(item.productId)) {
        context.addIssue({
          code: "custom",
          message: "Each product can only appear once",
          path: ["items", index, "productId"],
        });
      }
      productIds.add(item.productId);
    }
  });

export const checkoutResponseSchema = z.object({
  orderReference: z.string().min(1),
  confirmationToken: z.string().min(32),
  idempotent: z.boolean(),
});

export type CheckoutDetails = z.infer<typeof checkoutDetailsSchema>;
export type CheckoutRequest = z.infer<typeof checkoutRequestSchema>;
export type CheckoutResponse = z.infer<typeof checkoutResponseSchema>;
