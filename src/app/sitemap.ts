import type { MetadataRoute } from "next";

import { getProducts } from "@/data/products";
import { getSiteUrl } from "@/lib/site-url";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const products = await getProducts();
  const staticPages = [
    ["/about", "monthly", 0.6],
    ["/contact", "monthly", 0.6],
    ["/shipping-policy", "monthly", 0.5],
    ["/returns-refunds", "monthly", 0.5],
    ["/privacy", "monthly", 0.4],
    ["/terms", "monthly", 0.4],
  ] as const;
  return [
    { url: new URL("/", siteUrl).toString(), changeFrequency: "weekly", priority: 1 },
    { url: new URL("/products", siteUrl).toString(), changeFrequency: "daily", priority: 0.9 },
    ...staticPages.map(([path, changeFrequency, priority]) => ({
      url: new URL(path, siteUrl).toString(),
      changeFrequency,
      priority,
    })),
    ...products.map((product) => ({
      url: new URL(`/products/${product.slug}`, siteUrl).toString(),
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
