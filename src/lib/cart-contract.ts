import { z } from "zod";

export const cartProductsRequestSchema = z.object({
  ids: z.array(z.uuid()).max(20),
});

export const cartProductSchema = z.object({
  id: z.uuid(),
  slug: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  imageUrl: z.string().min(1),
  pricePaise: z.int().nonnegative(),
  compareAtPricePaise: z.int().nonnegative().nullable(),
  packSizeGrams: z.int().positive(),
  stockQuantity: z.int().nonnegative(),
});

export const cartProductsResponseSchema = z.object({
  products: z.array(cartProductSchema),
  shipping: z.object({
    standardShippingPaise: z.int().nonnegative(),
    freeShippingThresholdPaise: z.int().nonnegative(),
  }),
});

export type CartProduct = z.infer<typeof cartProductSchema>;
export type CartProductsResponse = z.infer<typeof cartProductsResponseSchema>;
