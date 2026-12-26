"use client";

import { Heart } from "lucide-react";
import { toast } from "sonner";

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

    toast.success("Saved to wishlist", {
      id: productId,
      description: productName,
      icon: <Heart className="size-5 fill-current" aria-hidden="true" />,
      classNames: {
        toast: "!gap-3 [&&]:!border-primary [&&]:!bg-primary [&&]:!pr-14 [&&]:!shadow-lg",
        icon: "[&&]:!m-0 [&&]:!size-10 !justify-center rounded-full bg-accent text-primary",
        title: "[&&]:!font-extrabold [&&]:!text-primary-foreground",
        description: "[&&]:!mt-0 [&&]:!text-[13px] [&&]:!text-primary-foreground/80 wrap-anywhere",
        closeButton: "[&&]:!size-9 !transform-none [&&]:!text-primary-foreground/75 [&&]:hover:!bg-white/10 [&&]:focus-visible:!ring-accent [&>svg]:size-4",
      },
    });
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
