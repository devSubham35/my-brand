import Link from "next/link";

import { AddToCartButton } from "@/components/products/add-to-cart-button";
import { ProductImage } from "@/components/products/product-image";
import type { ProductCardData } from "@/data/products";
import { formatPrice } from "@/lib/format";

type ProductCardProps = { product: ProductCardData; priority?: boolean };

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const inStock = product.stockQuantity > 0;

  return (
    <article className="group overflow-hidden rounded-[2rem] border border-primary/10 bg-card shadow-[0_12px_40px_rgba(24,61,43,0.08)]">
      <Link href={`/products/${product.slug}`} className="relative block aspect-square overflow-hidden bg-secondary">
        <ProductImage src={product.imageUrl} alt={`${product.name} makhana pack and serving bowl`} fill priority={priority} sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw" className="object-cover transition-transform duration-500 group-hover:scale-[1.03]" />
        <span className="absolute left-5 top-5 rounded-full bg-background/90 px-3 py-1.5 text-[0.65rem] font-black uppercase tracking-[0.12em] text-primary backdrop-blur">{product.packSizeGrams} g</span>
        {!inStock && <span className="absolute right-5 top-5 rounded-full bg-primary px-3 py-1.5 text-[0.65rem] font-black uppercase tracking-[0.12em] text-background">Sold out</span>}
      </Link>
      <div className="p-6">
        <Link href={`/products/${product.slug}`}><h3 className="text-2xl font-black tracking-[-0.04em] text-primary transition-colors hover:text-primary/70">{product.name}</h3></Link>
        <p className="mt-3 line-clamp-2 min-h-12 text-sm leading-6 text-muted-foreground">{product.description}</p>
        <div className="mt-6 flex items-center justify-between gap-4">
          <span className="text-lg font-black text-primary">{formatPrice(product.pricePaise)}</span>
          <AddToCartButton productId={product.id} productName={product.name} disabled={!inStock} size="sm" />
        </div>
      </div>
    </article>
  );
}
