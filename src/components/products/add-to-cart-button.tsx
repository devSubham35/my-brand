"use client";

import { Check, Plus } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useCartStore } from "@/stores/cart-store";

type AddToCartButtonProps = {
  productId: string;
  productName: string;
  quantity?: number;
  disabled?: boolean;
  className?: string;
  size?: "sm" | "default" | "lg";
};

export function AddToCartButton({ productId, productName, quantity = 1, disabled = false, className, size = "default" }: AddToCartButtonProps) {
  const addItem = useCartStore((state) => state.addItem);
  const [added, setAdded] = useState(false);

  const handleAdd = () => {
    addItem(productId, quantity);
    toast.success(`${productName} added to your bag.`, {
      description: `${quantity} ${quantity === 1 ? "item" : "items"} added.`,
    });
    setAdded(true);
    window.setTimeout(() => setAdded(false), 1400);
  };

  return (
    <Button type="button" size={size} disabled={disabled} onClick={handleAdd} className={cn(className)} aria-label={`Add ${quantity} ${productName} to cart`}>
      {added ? <>Added <Check className="size-4" /></> : <>Add to bag <Plus className="size-4" /></>}
    </Button>
  );
}
