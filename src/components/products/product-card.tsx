import Link from "next/link";
import { Star } from "lucide-react";

import { ProductCardActions } from "@/components/products/product-card-actions";
import { ProductCardGallery } from "@/components/products/product-card-gallery";
import type { ProductCardData } from "@/data/products";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

type ProductCardProps = { product: ProductCardData; priority?: boolean; className?: string };

export function ProductCard({ product, priority = false, className }: ProductCardProps) {
  const inStock = product.stockQuantity > 0;
  const hasDiscount = product.compareAtPricePaise !== null && product.compareAtPricePaise > product.pricePaise;
  const discountPercent = hasDiscount
    ? Math.round(((product.compareAtPricePaise! - product.pricePaise) / product.compareAtPricePaise!) * 100)
    : 0;
  const galleryImages = product.galleryImages.length > 0
    ? product.galleryImages
    : [{ url: product.imageUrl, alt: `${product.name} makhana pack and serving bowl` }];
  const productHref = `/products/${product.slug}`;

  return (
    <article className={cn("group relative flex h-full min-w-0 flex-col overflow-hidden rounded-[1.75rem] border border-primary/10 bg-white shadow-[0_12px_34px_rgba(24,61,43,0.08)] transition duration-300 hover:-translate-y-1 hover:border-primary/20 hover:shadow-[0_18px_44px_rgba(24,61,43,0.12)]", className)}>
      <ProductCardGallery key={product.imageUrl} displayUrl={product.imageUrl} images={galleryImages} productName={product.name} productHref={productHref} priority={priority} />
      {!inStock && <span className="pointer-events-none absolute right-4 top-4 rounded-full bg-primary px-3 py-1.5 text-[0.65rem] font-black uppercase tracking-[0.1em] text-background shadow-sm">Sold out</span>}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-3">
          <Link href={productHref} className="min-w-0 rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <h3 className="text-lg font-black tracking-[-0.03em] text-primary transition-colors hover:text-primary/70">{product.name}</h3>
          </Link>
          <span className="shrink-0 rounded-full bg-secondary px-2.5 py-1 text-xs font-black text-primary">{product.packSizeGrams} g</span>
        </div>

        <Link href={`${productHref}#customer-reviews-title`} className="mt-1.5 flex w-fit items-center gap-1.5 text-xs">
          <Star className="size-3.5 fill-amber-400 text-amber-500" aria-hidden="true" />
          {product.reviewSummary.count > 0 && <strong>{product.reviewSummary.average}/5</strong>}
          <span className="text-muted-foreground">{product.reviewSummary.count
            ? `${product.reviewSummary.count} ${product.reviewSummary.count === 1 ? "review" : "reviews"}`
            : "No reviews yet"}</span>
        </Link>

        <div className="mt-auto pt-3.5">
          <div className="flex min-h-8 flex-wrap items-center gap-2">
            <strong className="text-2xl font-black leading-none text-primary">{formatPrice(product.pricePaise)}</strong>
            {hasDiscount && <del className="text-sm font-semibold text-muted-foreground">{formatPrice(product.compareAtPricePaise!)}</del>}
            {hasDiscount && <span className="rounded-full bg-accent/20 px-2.5 py-1 text-[0.65rem] font-black text-primary">Save {discountPercent}%</span>}
          </div>

          <ProductCardActions product={product} showWishlist className="mt-3" />
        </div>
      </div>
    </article>
  );
}
