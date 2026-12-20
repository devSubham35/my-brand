import { z } from "zod";

export const wishlistProductsRequestSchema = z.object({
  ids: z.array(z.uuid()).max(50),
});

const wishlistImageSchema = z.object({
  url: z.string().min(1),
  alt: z.string(),
});

export const wishlistProductSchema = z.object({
  id: z.uuid(),
  slug: z.string().min(1),
  name: z.string().min(1),
  description: z.string(),
  imageUrl: z.string().min(1),
  galleryImages: z.array(wishlistImageSchema),
  pricePaise: z.int().nonnegative(),
  compareAtPricePaise: z.int().nonnegative().nullable(),
  packSizeGrams: z.int().positive(),
  stockQuantity: z.int().nonnegative(),
});

export const wishlistProductsResponseSchema = z.object({
  products: z.array(wishlistProductSchema),
});

export type WishlistProduct = z.infer<typeof wishlistProductSchema>;
export type WishlistProductsResponse = z.infer<typeof wishlistProductsResponseSchema>;
