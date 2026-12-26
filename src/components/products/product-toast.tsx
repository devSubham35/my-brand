import { Heart, ShoppingCart } from "lucide-react";
import { toast } from "sonner";

export function isMobileStorefront() {
  return window.matchMedia("(max-width: 767px)").matches;
}

export function showProductToast(destination: "cart" | "wishlist", productId: string, productName: string) {
  const cart = destination === "cart";
  toast.success(cart ? "Added to cart" : "Saved to wishlist", {
    id: cart ? "cart-" + productId : productId,
    description: productName,
    position: isMobileStorefront() ? "top-center" : "bottom-right",
    icon: cart
      ? <ShoppingCart className="size-5" aria-hidden="true" />
      : <Heart className="size-5 fill-current" aria-hidden="true" />,
    classNames: {
      toast: "!gap-3 [&&]:!border-primary [&&]:!bg-primary [&&]:!pr-14 [&&]:!shadow-lg",
      icon: "[&&]:!m-0 [&&]:!size-10 !justify-center rounded-full bg-accent text-primary",
      title: "[&&]:!font-extrabold [&&]:!text-primary-foreground",
      description: "[&&]:!mt-0 [&&]:!text-[13px] [&&]:!text-primary-foreground/80 wrap-anywhere",
      closeButton: "[&&]:!size-9 !transform-none [&&]:!text-primary-foreground/75 [&&]:hover:!bg-white/10 [&&]:focus-visible:!ring-accent [&>svg]:size-4",
    },
  });
}
