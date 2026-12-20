import "server-only";

import { unstable_cache } from "next/cache";
import { cache } from "react";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";

import { db } from "@/db";
import { productImages, products } from "@/db/schema";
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
      order by ${productImages.isPrimary} desc, ${productImages.position} asc, ${productImages.id} asc
    )
    from ${productImages}
    where ${productImages.productId} = ${products}.${products.id}
  ),
  '[]'::json
)`;

const productCardSelection = {
  id: products.id,
  slug: products.slug,
  name: products.name,
  description: products.description,
  imageUrl: productImageUrl,
  galleryImages: productGalleryImages,
  pricePaise: products.pricePaise,
  compareAtPricePaise: products.compareAtPricePaise,
  packSizeGrams: products.packSizeGrams,
  stockQuantity: products.stockQuantity,
};

export type ProductCardData = {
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
  ingredients: string[];
  nutrition: (typeof products.$inferSelect)["nutrition"];
};

const getCachedProducts = unstable_cache(async (): Promise<ProductCardData[]> => {
  return db
    .select(productCardSelection)
    .from(products)
    .where(eq(products.active, true))
    .orderBy(desc(products.stockQuantity), asc(products.name));
}, ["storefront-products-v8"], { tags: [PRODUCTS_CACHE_TAG], revalidate: 300 });

export const getProducts = cache(getCachedProducts);

const getCachedFeaturedProducts = unstable_cache(
  async (): Promise<ProductCardData[]> => {
    return db
      .select(productCardSelection)
      .from(products)
      .where(and(eq(products.active, true), eq(products.featured, true)))
      .orderBy(desc(products.stockQuantity), asc(products.name))
      .limit(3);
  }, ["storefront-featured-products-v8"], { tags: [PRODUCTS_CACHE_TAG], revalidate: 300 },
);

export const getFeaturedProducts = cache(getCachedFeaturedProducts);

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

const getCachedProductBySlug = unstable_cache(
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
  }, ["storefront-product-by-slug-v8"], { tags: [PRODUCTS_CACHE_TAG], revalidate: 300 },
);

export const getProductBySlug = cache(getCachedProductBySlug);

export async function getProductsByIds(
  ids: string[],
): Promise<ProductCardData[]> {
  if (ids.length === 0) return [];

  return db
    .select(productCardSelection)
    .from(products)
    .where(and(eq(products.active, true), inArray(products.id, ids)));
}
