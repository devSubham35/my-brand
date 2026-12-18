import "server-only";

import { cache } from "react";
import { and, asc, desc, eq, inArray } from "drizzle-orm";

import { db } from "@/db";
import { productImages, products } from "@/db/schema";

const productCardSelection = {
  id: products.id,
  slug: products.slug,
  name: products.name,
  description: products.description,
  imageUrl: products.imageUrl,
  pricePaise: products.pricePaise,
  packSizeGrams: products.packSizeGrams,
  stockQuantity: products.stockQuantity,
};

export type ProductCardData = {
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  pricePaise: number;
  packSizeGrams: number;
  stockQuantity: number;
};

export type ProductNavigationData = Pick<ProductCardData, "id" | "slug" | "name">;

export type ProductDetailData = ProductCardData & {
  ingredients: string[];
  nutrition: (typeof products.$inferSelect)["nutrition"];
  galleryImages: Array<{ url: string; alt: string }>;
};

export const getProducts = cache(async (): Promise<ProductCardData[]> => {
  return db
    .select(productCardSelection)
    .from(products)
    .where(eq(products.active, true))
    .orderBy(desc(products.stockQuantity), asc(products.name));
});

export const getFeaturedProducts = cache(
  async (): Promise<ProductCardData[]> => {
    return db
      .select(productCardSelection)
      .from(products)
      .where(and(eq(products.active, true), eq(products.featured, true)))
      .orderBy(desc(products.stockQuantity), asc(products.name))
      .limit(3);
  },
);

export const getShopNavigationProducts = cache(
  async (): Promise<ProductNavigationData[]> => {
    return db
      .select({ id: products.id, slug: products.slug, name: products.name })
      .from(products)
      .where(and(eq(products.active, true), eq(products.featured, true)))
      .orderBy(desc(products.stockQuantity), asc(products.name))
      .limit(3);
  },
);

export const getProductBySlug = cache(
  async (slug: string): Promise<ProductDetailData | null> => {
    const [product] = await db
      .select({
        ...productCardSelection,
        ingredients: products.ingredients,
        nutrition: products.nutrition,
      })
      .from(products)
      .where(and(eq(products.slug, slug), eq(products.active, true)))
      .limit(1);

    if (!product) return null;
    const images = await db
      .select({ id: productImages.id, alt: productImages.altText })
      .from(productImages)
      .where(eq(productImages.productId, product.id))
      .orderBy(desc(productImages.isPrimary), asc(productImages.position), asc(productImages.id));

    return {
      ...product,
      galleryImages: images.length
        ? images.map((image) => ({ url: `/api/product-images/${image.id}`, alt: image.alt }))
        : [{ url: product.imageUrl, alt: `${product.name} makhana pack` }],
    };
  },
);

export async function getProductsByIds(
  ids: string[],
): Promise<ProductCardData[]> {
  if (ids.length === 0) return [];

  return db
    .select(productCardSelection)
    .from(products)
    .where(and(eq(products.active, true), inArray(products.id, ids)));
}
