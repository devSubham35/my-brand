"use client";

import { Heart } from "lucide-react";
import { toast } from "sonner";

import { showProductToast } from "@/components/products/product-toast";
import { Button } from "@/components/ui/button";
import { useWishlistProductIds } from "@/hooks/use-wishlist-product-ids";
import { cn } from "@/lib/utils";
import { useWishlistStore } from "@/stores/wishlist-store";

type WishlistButtonProps = {
  productId: string;
  productName: string;
  className?: string;
};

export function WishlistButton({ productId, productName, className }: WishlistButtonProps) {
  const productIds = useWishlistProductIds();
  const isSaved = productIds.includes(productId);
  const toggleProduct = useWishlistStore((state) => state.toggleProduct);

  const handleToggle = () => {
    const saved = toggleProduct(productId);
    if (!saved) {
      toast.dismiss(productId);
      return;
    }

    showProductToast("wishlist", productId, productName);
  };

  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      onClick={handleToggle}
      aria-label={isSaved ? `Remove ${productName} from wishlist` : `Add ${productName} to wishlist`}
      aria-pressed={isSaved}
      className={cn(
        "size-11 shrink-0 border-primary/15 bg-white text-primary hover:border-primary/30 hover:bg-secondary",
        isSaved && "border-primary/15 bg-white text-accent shadow-none hover:border-primary/30 hover:bg-white hover:text-accent",
        className,
      )}
    >
      <Heart className={cn("size-4.5", isSaved && "fill-current")} aria-hidden="true" />
    </Button>
  );
}
