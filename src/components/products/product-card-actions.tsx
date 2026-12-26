"use client";

import { Minus, PackageX, Plus } from "lucide-react";

import { AddToCartButton } from "@/components/products/add-to-cart-button";
import { Button } from "@/components/ui/button";
import { WishlistButton } from "@/components/wishlist/wishlist-button";
import { useCartItemQuantity } from "@/hooks/use-cart-item-quantity";
import type { CartProduct } from "@/lib/cart-contract";
import { cn } from "@/lib/utils";
import { MAX_CART_QUANTITY, useCartStore } from "@/stores/cart-store";

type ProductCardActionsProps = {
  product: CartProduct;
  showWishlist?: boolean;
  compact?: boolean;
  onAdded?: () => void;
  className?: string;
};

export function ProductCardActions({ product, showWishlist = false, compact = false, onAdded, className }: ProductCardActionsProps) {
  const quantity = useCartItemQuantity(product.id);
  const setQuantity = useCartStore((state) => state.setQuantity);
  const maxQuantity = Math.min(MAX_CART_QUANTITY, product.stockQuantity);
  const inStock = maxQuantity > 0;

  return (
    <div className={cn("flex min-w-0 items-center gap-2", className)}>
      {showWishlist && <WishlistButton productId={product.id} productName={product.name} />}

      {inStock ? quantity > 0 ? (
          <div className={cn("flex h-10 w-24 shrink-0 items-center rounded-full bg-secondary px-1", showWishlist && "ml-auto")}>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-full w-7 shrink-0 rounded-full px-0 text-primary hover:bg-transparent hover:text-primary disabled:text-primary/30 disabled:opacity-100"
              onClick={() => setQuantity(product.id, quantity - 1)}
              aria-label={`Decrease ${product.name} quantity`}
            >
              <Minus className="size-3.5" />
            </Button>
            <span className="flex min-w-0 flex-1 items-center justify-center text-sm font-black text-primary" aria-live="polite">{quantity}</span>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-full w-7 shrink-0 rounded-full px-0 text-primary hover:bg-transparent hover:text-primary disabled:text-primary/30 disabled:opacity-100"
              onClick={() => setQuantity(product.id, quantity + 1)}
              disabled={quantity >= maxQuantity}
              aria-label={`Increase ${product.name} quantity`}
            >
              <Plus className="size-3.5" />
            </Button>
          </div>
        ) : (
          <AddToCartButton
            product={product}
            onAdded={onAdded}
            label={compact ? "Add" : "Add to cart"}
            icon="cart"
            className="h-11 min-w-0 flex-1 px-3 text-sm shadow-sm"
          />
      ) : (
        <Button type="button" disabled className="h-11 min-w-0 flex-1 gap-1 px-1.5 text-sm whitespace-nowrap">
          <PackageX className="size-4" />Sold out
        </Button>
      )}
    </div>
  );
}
