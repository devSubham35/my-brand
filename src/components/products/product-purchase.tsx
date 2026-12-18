"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";

import { AddToCartButton } from "@/components/products/add-to-cart-button";
import { Button } from "@/components/ui/button";
import { MAX_CART_QUANTITY } from "@/stores/cart-store";

type ProductPurchaseProps = {
  productId: string;
  productName: string;
  stockQuantity: number;
};

export function ProductPurchase({ productId, productName, stockQuantity }: ProductPurchaseProps) {
  const maxQuantity = Math.min(MAX_CART_QUANTITY, stockQuantity);
  const [quantity, setQuantity] = useState(1);

  if (stockQuantity <= 0) {
    return <Button size="lg" className="w-full" disabled>Currently sold out</Button>;
  }

  return (
    <div className="flex flex-col gap-4 sm:flex-row">
      <div className="flex h-13 items-center justify-between rounded-full border-2 border-primary/15 bg-background px-2 sm:w-36">
        <Button type="button" variant="ghost" size="icon" className="size-9" onClick={() => setQuantity((value) => Math.max(1, value - 1))} disabled={quantity === 1} aria-label="Decrease quantity"><Minus className="size-4" /></Button>
        <span className="w-8 text-center font-black" aria-live="polite">{quantity}</span>
        <Button type="button" variant="ghost" size="icon" className="size-9" onClick={() => setQuantity((value) => Math.min(maxQuantity, value + 1))} disabled={quantity === maxQuantity} aria-label="Increase quantity"><Plus className="size-4" /></Button>
      </div>
      <AddToCartButton productId={productId} productName={productName} quantity={quantity} size="lg" className="flex-1" />
    </div>
  );
}
