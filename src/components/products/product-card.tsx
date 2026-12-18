import Link from "next/link";
import { ArrowUpRight, PackageX } from "lucide-react";

import { AddToCartButton } from "@/components/products/add-to-cart-button";
import { ProductImage } from "@/components/products/product-image";
import { Button } from "@/components/ui/button";
import type { ProductCardData } from "@/data/products";
import { formatPrice } from "@/lib/format";

type ProductCardProps = { product: ProductCardData; priority?: boolean };

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const inStock = product.stockQuantity > 0;

  return (
    <article className="group flex min-w-0 flex-col overflow-hidden rounded-[1.75rem] border border-primary/10 bg-white shadow-[0_12px_40px_rgba(24,61,43,0.07)] transition duration-300 hover:-translate-y-1 hover:border-primary/20 hover:shadow-[0_20px_50px_rgba(24,61,43,0.12)] sm:rounded-[2rem]">
      <Link href={`/products/${product.slug}`} className="relative block aspect-[4/3] overflow-hidden bg-secondary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-accent">
        <ProductImage src={product.imageUrl} alt={`${product.name} makhana pack and serving bowl`} fill priority={priority} sizes="(max-width: 639px) 100vw, (max-width: 1023px) 50vw, 33vw" className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.045]" />
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-4 sm:p-5">
          <span className="rounded-full border border-primary/10 bg-background/92 px-3 py-1.5 text-[0.62rem] font-black uppercase tracking-[0.12em] text-primary shadow-sm backdrop-blur">{product.packSizeGrams} g</span>
          {!inStock && <span className="rounded-full bg-primary px-3 py-1.5 text-[0.62rem] font-black uppercase tracking-[0.12em] text-background shadow-sm">Sold out</span>}
        </div>
      </Link>
      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <Link href={`/products/${product.slug}`} className="rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><h3 className="text-xl font-black tracking-[-0.04em] text-primary transition-colors hover:text-primary/70 sm:text-2xl">{product.name}</h3></Link>
          <ArrowUpRight className="mt-1 size-4 shrink-0 text-primary/30 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-primary" aria-hidden="true" />
        </div>
        <p className="mt-2 line-clamp-2 text-sm leading-6 text-muted-foreground">{product.description}</p>
        <div className="mt-auto flex items-end justify-between gap-4 pt-6">
          <span><small className="block text-[0.62rem] font-black uppercase tracking-[0.14em] text-primary/45">Price</small><strong className="mt-0.5 block text-xl font-black text-primary">{formatPrice(product.pricePaise)}</strong></span>
          {inStock ? (
            <AddToCartButton productId={product.id} productName={product.name} size="sm" className="shrink-0" />
          ) : (
            <Button type="button" size="sm" disabled className="shrink-0"><PackageX className="size-4" />Sold out</Button>
          )}
        </div>
      </div>
    </article>
  );
}
