"use client";

import { Plus, ShoppingCart } from "lucide-react";
import { useCartDrawerStore } from "@/stores/cart-drawer-store";
import { toast } from "sonner";

import { isMobileStorefront, showProductToast } from "@/components/products/product-toast";
import { Button } from "@/components/ui/button";
import type { CartProduct } from "@/lib/cart-contract";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cart-store";

type AddToCartButtonProps = {
  product: CartProduct;
  quantity?: number;
  onAdded?: () => void;
  disabled?: boolean;
  className?: string;
  size?: "sm" | "default" | "lg";
  label?: string;
  icon?: "plus" | "cart";
};

export function AddToCartButton({ product, quantity = 1, onAdded, disabled = false, className, size = "default", label = "Add to bag", icon = "plus" }: AddToCartButtonProps) {
  const addItem = useCartStore((state) => state.addItem);
  const setCartOpen = useCartDrawerStore((state) => state.setOpen);

  const handleAdd = () => {
    addItem(product, quantity);
    onAdded?.();
    if (isMobileStorefront()) {
      showProductToast("cart", product.id, product.name);
      return;
    }
    toast.dismiss();
    setCartOpen(true);
  };

  return (
    <Button type="button" size={size} disabled={disabled} onClick={handleAdd} className={cn(className)} aria-label={`Add ${quantity} ${product.name} to cart`}>
      {icon === "cart" ? <ShoppingCart className="size-5" /> : <Plus className="size-4" />}{label}
    </Button>
  );
}
