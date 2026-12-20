"use client";

import { Check, Plus, ShoppingCart } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import type { CartProduct } from "@/lib/cart-contract";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cart-store";

type AddToCartButtonProps = {
  product: CartProduct;
  quantity?: number;
  disabled?: boolean;
  className?: string;
  size?: "sm" | "default" | "lg";
  label?: string;
  icon?: "plus" | "cart";
};

export function AddToCartButton({ product, quantity = 1, disabled = false, className, size = "default", label = "Add to bag", icon = "plus" }: AddToCartButtonProps) {
  const addItem = useCartStore((state) => state.addItem);
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    addItem(product, quantity);
    toast.success(`${product.name} added to your bag.`, {
      description: `${quantity} ${quantity === 1 ? "item" : "items"} added.`,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };

  return (
    <Button type="button" size={size} disabled={disabled} onClick={handleAdd} className={cn(className)} aria-label={`Add ${quantity} ${product.name} to cart`}>
      {added ? <>Added <Check className="size-4" /></> : <>{icon === "cart" ? <ShoppingCart className="size-5" /> : <Plus className="size-4" />}{label}</>}
    </Button>
  );
}
