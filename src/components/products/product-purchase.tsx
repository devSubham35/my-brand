"use client";

import { ProductCardActions } from "@/components/products/product-card-actions";
import type { CartProduct } from "@/lib/cart-contract";

type ProductPurchaseProps = { product: CartProduct };

export function ProductPurchase({ product }: ProductPurchaseProps) {
  return <ProductCardActions product={product} className="max-w-[22rem]" />;
}
