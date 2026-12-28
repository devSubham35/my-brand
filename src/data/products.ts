import "server-only";

import { unstable_cache } from "next/cache";
import { connection } from "next/server";
import { cache } from "react";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";

import { db } from "@/db";
import { inventoryReservations, productImages, products } from "@/db/schema";
import { PRODUCTS_CACHE_TAG } from "@/data/cache-tags";

const productImageUrl = sql<string>`coalesce(
  (
    select '/api/product-images/' || ${productImages.id}::text
    from ${productImages}
    where ${productImages.productId} = ${products}.${products.id}
    order by ${productImages.isPrimary} desc, ${productImages.position} asc, ${productImages.id} asc
    limit 1
  ),
  '/images/products/' || ${products.slug} || '.webp'
)`;

const productGalleryImages = sql<Array<{ url: string; alt: string }>>`coalesce(
  (
    select json_agg(
      json_build_object(
        'url', '/api/product-images/' || ${productImages.id}::text,
        'alt', ${productImages.altText}
      )
      order by ${productImages.position} asc, ${productImages.id} asc
    )
    from ${productImages}
    where ${productImages.productId} = ${products}.${products.id}
  ),
  '[]'::json
)`;

const availableStock = sql<number>`greatest(0, ${products.stockQuantity} - coalesce(
  (
    select sum(${inventoryReservations.quantity})::int
    from ${inventoryReservations}
    where ${inventoryReservations.productId} = ${products}.${sql.identifier(products.id.name)}
      and ${inventoryReservations.releasedAt} is null
      and ${inventoryReservations.consumedAt} is null
      and ${inventoryReservations.expiresAt} > now()
  ),
  0
))`;

const productSummarySelection = {
  id: products.id,
  slug: products.slug,
  name: products.name,
  description: products.description,
  imageUrl: productImageUrl,
  pricePaise: products.pricePaise,
  compareAtPricePaise: products.compareAtPricePaise,
  packSizeGrams: products.packSizeGrams,
  stockQuantity: availableStock,
};

type ReviewSummary = { count: number; average: string | null };

const productCardSelection = {
  ...productSummarySelection,
  galleryImages: productGalleryImages,
  reviewSummary: sql<ReviewSummary>`(
    select json_build_object('count', count(*), 'average', round(avg(r.rating), 1)::text)
    from reviews r where r.product_id = ${products}.${sql.identifier(products.id.name)} and r.status = 'published'
  )`,
};

export function getAccountPicks() {
  return db
    .select(productSummarySelection)
    .from(products)
    .where(and(eq(products.active, true), sql`${availableStock} > 0`))
    .orderBy(desc(products.featured), desc(products.stockQuantity), asc(products.name))
    .limit(3);
}

export type ProductCardData = {
  reviewSummary: ReviewSummary;
  id: string;
  slug: string;
  name: string;
  description: string;
  imageUrl: string;
  galleryImages: Array<{ url: string; alt: string }>;
  pricePaise: number;
  compareAtPricePaise: number | null;
  packSizeGrams: number;
  stockQuantity: number;
};

export type ProductNavigationData = Pick<ProductCardData, "id" | "slug" | "name">;

export type ProductDetailData = ProductCardData & {
  sampleIngredients: boolean;
  benefits: string;
  ingredients: string[];
  nutrition: (typeof products.$inferSelect)["nutrition"];
};

export const getProducts = cache(async (): Promise<ProductCardData[]> => {
  return db
    .select(productCardSelection)
    .from(products)
    .where(eq(products.active, true))
    .orderBy(desc(products.stockQuantity), asc(products.name));
});

const getCachedShopNavigationProducts = unstable_cache(
  async (): Promise<ProductNavigationData[]> => {
    return db
      .select({ id: products.id, slug: products.slug, name: products.name })
      .from(products)
      .where(and(eq(products.active, true), eq(products.featured, true)))
      .orderBy(desc(products.stockQuantity), asc(products.name))
      .limit(3);
  }, ["storefront-navigation-products-v5"], { tags: [PRODUCTS_CACHE_TAG], revalidate: 300 },
);

export const getShopNavigationProducts = cache(getCachedShopNavigationProducts);

export const getProductBySlug = cache(
  async (slug: string): Promise<ProductDetailData | null> => {
    await connection();
    const [product] = await db
      .select({
        ...productCardSelection,
        sampleIngredients: products.sampleIngredients,
        benefits: products.benefits,
        ingredients: products.ingredients,
        nutrition: products.nutrition,
      })
      .from(products)
      .where(and(eq(products.slug, slug), eq(products.active, true)))
      .limit(1);

    if (!product) return null;
    return {
      ...product,
      galleryImages: product.galleryImages.length
        ? product.galleryImages
        : [{ url: product.imageUrl, alt: `${product.name} makhana pack` }],
    };
  },
);

export async function getCartProductsByIds(ids: string[]) {
  if (!ids.length) return [];
  return db.select(productSummarySelection).from(products)
    .where(and(eq(products.active, true), inArray(products.id, ids)));
}

export async function getWishlistProductsByIds(ids: string[]) {
  if (!ids.length) return [];
  return db.select({ ...productSummarySelection, galleryImages: productGalleryImages }).from(products)
    .where(and(eq(products.active, true), inArray(products.id, ids)));
}
