"use client";

import Link from "next/link";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useMemo } from "react";

import { Button } from "@/components/ui/button";
import { ProductImage } from "@/components/products/product-image";
import { useCartProducts } from "@/hooks/use-cart-products";
import { formatPrice } from "@/lib/format";
import { MAX_CART_QUANTITY, useCartStore } from "@/stores/cart-store";

export function CartView() {
  const items = useCartStore((state) => state.items);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const removeItem = useCartStore((state) => state.removeItem);
  const productIds = items.map((item) => item.productId);
  const productsQuery = useCartProducts(productIds);

  const productMap = useMemo(
    () => new Map((productsQuery.data?.products ?? []).map((product) => [product.id, product])),
    [productsQuery.data?.products],
  );
  const availableLines = items.flatMap((item) => {
    const product = productMap.get(item.productId);
    return product ? [{ ...item, product }] : [];
  });
  const unavailableItems = items.filter(
    (item) => !productMap.has(item.productId),
  );
  const hasInvalidQuantity = availableLines.some(
    (line) => line.quantity > line.product.stockQuantity,
  );
  const canCheckout =
    availableLines.length > 0 &&
    unavailableItems.length === 0 &&
    !hasInvalidQuantity;
  const subtotalPaise = availableLines.reduce(
    (total, line) => total + line.product.pricePaise * line.quantity,
    0,
  );
  if (items.length === 0) {
    return (
      <div className="flex min-h-72 flex-col items-center justify-center rounded-[2rem] border border-dashed border-primary/20 bg-card text-center">
        <span className="grid size-20 place-items-center rounded-full bg-secondary text-primary"><ShoppingBag className="size-8" /></span>
        <h2 className="mt-6 text-2xl font-black text-primary">Your bag is feeling light.</h2>
        <p className="mt-2 text-sm text-muted-foreground">Choose a flavour and give it something crunchy to carry.</p>
        <Button className="mt-7" asChild><Link href="/products">Browse flavours</Link></Button>
      </div>
    );
  }

  if (productsQuery.isPending) {
    return (
      <div className="space-y-4" aria-label="Loading shopping cart">
        {Array.from({ length: Math.max(items.length, 2) }, (_, index) => (
          <div key={index} className="h-36 animate-pulse rounded-[2rem] bg-muted" />
        ))}
      </div>
    );
  }

  if (productsQuery.isError) {
    return (
      <div className="rounded-[2rem] border border-primary/10 bg-card p-10 text-center">
        <h2 className="text-2xl font-black text-primary">Your bag could not be refreshed.</h2>
        <p className="mt-2 text-sm text-muted-foreground">Try again to retrieve current product prices and stock.</p>
        <Button className="mt-5" variant="outline" onClick={() => void productsQuery.refetch()} disabled={productsQuery.isFetching}>{productsQuery.isFetching ? "Refreshing…" : "Try again"}</Button>
      </div>
    );
  }

  return (
    <div className="grid gap-7 lg:grid-cols-[1fr_22rem] lg:items-start">
      <div className="space-y-4">
        {availableLines.map(({ product, quantity }) => {
          const maxQuantity = Math.min(MAX_CART_QUANTITY, product.stockQuantity);
          return (
            <article key={product.id} className="grid grid-cols-[6.5rem_1fr] gap-5 rounded-[2rem] border border-primary/10 bg-card p-4 sm:grid-cols-[8rem_1fr] sm:p-5">
              <Link href={`/products/${product.slug}`} className="relative aspect-square overflow-hidden rounded-2xl bg-secondary">
                <ProductImage src={product.imageUrl} alt={product.name} fill sizes="128px" className="object-cover" />
              </Link>
              <div className="flex min-w-0 flex-col justify-between gap-5">
                <div className="flex justify-between gap-3">
                  <div>
                    <Link href={`/products/${product.slug}`} className="text-xl font-black tracking-[-0.035em] text-primary hover:text-primary/70">{product.name}</Link>
                    <p className="mt-1 text-xs font-bold uppercase tracking-[0.12em] text-muted-foreground">{product.packSizeGrams} g pack</p>
                  </div>
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(product.id)} className="size-9 shrink-0 text-muted-foreground hover:text-primary" aria-label={`Remove ${product.name}`}><Trash2 className="size-4" /></Button>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center rounded-full border border-primary/15">
                    <Button type="button" variant="ghost" size="icon" className="size-9" onClick={() => setQuantity(product.id, quantity - 1)} aria-label={`Decrease ${product.name} quantity`}><Minus className="size-3" /></Button>
                    <span className="w-8 text-center text-sm font-black">{quantity}</span>
                    <Button type="button" variant="ghost" size="icon" className="size-9" onClick={() => setQuantity(product.id, quantity + 1)} disabled={quantity >= maxQuantity} aria-label={`Increase ${product.name} quantity`}><Plus className="size-3" /></Button>
                  </div>
                  <span className="font-black text-primary">{formatPrice(product.pricePaise * quantity)}</span>
                </div>
                {quantity > product.stockQuantity && <p className="text-xs font-bold text-red-700">Only {product.stockQuantity} packs are available. Reduce the quantity to continue.</p>}
              </div>
            </article>
          );
        })}
        {unavailableItems.map((item) => (
          <article key={item.productId} className="flex items-center justify-between gap-4 rounded-[2rem] border border-red-900/15 bg-red-50 p-6">
            <div>
              <h2 className="font-black text-red-950">A saved product is no longer available.</h2>
              <p className="mt-1 text-sm text-red-900/65">Remove it from the bag before checkout.</p>
            </div>
            <Button type="button" variant="ghost" size="icon" onClick={() => removeItem(item.productId)} className="size-10 shrink-0 text-red-900 hover:bg-red-100" aria-label="Remove unavailable item"><Trash2 className="size-4" /></Button>
          </article>
        ))}
      </div>

      <aside className="rounded-[2rem] bg-primary p-7 text-primary-foreground lg:sticky lg:top-28">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-accent">Order summary</p>
        <div className="mt-7 flex justify-between border-b border-primary-foreground/15 pb-5 text-sm"><span className="text-primary-foreground/65">Subtotal</span><span className="font-black">{formatPrice(subtotalPaise)}</span></div>
        <p className="mt-5 text-xs leading-5 text-primary-foreground/55">Prices and stock were refreshed from the server. Checkout will verify them again before creating an order.</p>
        {canCheckout ? (
          <Button variant="lime" size="lg" className="mt-7 w-full" asChild><Link href="/checkout">Continue to checkout</Link></Button>
        ) : (
          <Button variant="lime" size="lg" className="mt-7 w-full" disabled>Resolve bag issues</Button>
        )}
        <Link href="/products" className="mt-5 block text-center text-xs font-bold text-primary-foreground/60 hover:text-primary-foreground">Keep shopping</Link>
      </aside>
    </div>
  );
}
