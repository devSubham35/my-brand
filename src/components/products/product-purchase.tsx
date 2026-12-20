"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";

import { AddToCartButton } from "@/components/products/add-to-cart-button";
import { Button } from "@/components/ui/button";
import type { CartProduct } from "@/lib/cart-contract";
import { MAX_CART_QUANTITY } from "@/stores/cart-store";

type ProductPurchaseProps = { product: CartProduct };

export function ProductPurchase({ product }: ProductPurchaseProps) {
  const maxQuantity = Math.min(MAX_CART_QUANTITY, product.stockQuantity);
  const [quantity, setQuantity] = useState(1);

  if (product.stockQuantity <= 0) {
    return <Button size="lg" className="w-full" disabled>Currently sold out</Button>;
  }

  return (
    <div className="grid gap-3 sm:grid-cols-[9rem_22rem] sm:items-end">
      <div className="space-y-2">
        <span className="text-xs font-bold uppercase tracking-[0.14em] text-primary/55">Quantity</span>
        <div className="flex h-12 items-center justify-between rounded-md border border-primary/15 bg-background px-1 shadow-sm">
          <Button type="button" variant="ghost" size="icon" className="size-9 rounded-sm" onClick={() => setQuantity((value) => Math.max(1, value - 1))} disabled={quantity === 1} aria-label="Decrease quantity"><Minus className="size-4" /></Button>
          <span className="w-8 text-center font-black" aria-live="polite">{quantity}</span>
          <Button type="button" variant="ghost" size="icon" className="size-9 rounded-sm" onClick={() => setQuantity((value) => Math.min(maxQuantity, value + 1))} disabled={quantity === maxQuantity} aria-label="Increase quantity"><Plus className="size-4" /></Button>
        </div>
      </div>
      <AddToCartButton product={product} quantity={quantity} size="lg" className="h-12 w-full self-end rounded-md shadow-none hover:shadow-none" />
    </div>
  );
}
