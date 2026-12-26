"use client";

import { ArrowLeft, ArrowRight, Heart, LoaderCircle, Trash2 } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { ProductCardActions } from "@/components/products/product-card-actions";
import { BrowseFlavoursLink } from "@/components/products/browse-flavours-link";
import { ProductImage } from "@/components/products/product-image";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useWishlistProductIds } from "@/hooks/use-wishlist-product-ids";
import { useWishlistProducts } from "@/hooks/use-wishlist-products";
import { formatPrice } from "@/lib/format";
import { useCartStore } from "@/stores/cart-store";
import { useWishlistStore } from "@/stores/wishlist-store";

export function WishlistDrawer({ open, setOpen }: { open: boolean; setOpen: (open: boolean) => void }) {
  const count = useWishlistProductIds().length;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="relative size-11 text-primary-foreground hover:bg-white/10 hover:text-white lg:size-10 xl:size-11"
          aria-label={`Open wishlist with ${count} ${count === 1 ? "item" : "items"}`}
        >
          <Heart className="size-5" aria-hidden="true" />
          {count > 0 && (
            <span className="absolute right-0.5 top-0.5 grid min-w-5 place-items-center rounded-full border-2 border-primary bg-accent px-1 text-[0.62rem] font-black leading-4 text-primary">
              {count > 9 ? "9+" : count}
            </span>
          )}
        </Button>
      </DialogTrigger>

      <DialogContent
        id="wishlist-drawer"
        showCloseButton={false}
        className="inset-y-0 right-0 left-auto top-0 h-dvh w-full max-w-[30rem] translate-x-0 translate-y-0 gap-0 overflow-hidden rounded-none border-y-0 border-r-0 border-l border-primary/10 bg-background p-0 shadow-[-24px_0_80px_rgba(10,31,21,0.28)] duration-300 data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-[30rem]"
      >
        <div className="flex h-full min-h-0 flex-col">
          <div className="flex h-20 shrink-0 items-center gap-3 border-b border-white/10 bg-primary px-4 text-primary-foreground sm:px-5">
            <DialogClose className="grid size-10 shrink-0 place-items-center rounded-lg text-white transition hover:bg-white/10 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" aria-label="Close wishlist">
              <ArrowLeft className="size-5" />
            </DialogClose>
            <div>
              <DialogTitle className="font-display text-2xl uppercase tracking-[-0.04em] text-white">Your wishlist</DialogTitle>
              <DialogDescription className="mt-1 text-xs font-bold text-white/55">
                {count} saved {count === 1 ? "flavour" : "flavours"}
              </DialogDescription>
            </div>
          </div>
          <WishlistDrawerContents closeDrawer={() => setOpen(false)} />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function WishlistDrawerContents({ closeDrawer }: { closeDrawer: () => void }) {
  const productIds = useWishlistProductIds();
  const cartCount = useCartStore((state) => state.items.reduce((total, item) => total + item.quantity, 0));
  const removeProduct = useWishlistStore((state) => state.removeProduct);
  const productsQuery = useWishlistProducts(productIds);

  if (productIds.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <span className="grid size-20 place-items-center rounded-full bg-secondary text-primary"><Heart className="size-8" /></span>
        <h2 className="mt-6 text-2xl font-black text-primary">Save your favourite crunch.</h2>
        <p className="mt-2 max-w-xs text-sm leading-6 text-muted-foreground">Tap the heart beside any flavour and it will appear here.</p>
        <Button className="mt-7" asChild><Link href="/products" onClick={closeDrawer}>Browse flavours</Link></Button>
      </div>
    );
  }

  if (productsQuery.isPending) {
    return (
      <div className="flex flex-1 items-center justify-center text-primary" role="status">
        <LoaderCircle className="size-7 animate-spin" />
        <span className="sr-only">Loading wishlist</span>
      </div>
    );
  }

  if (productsQuery.isError) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <h2 className="text-2xl font-black text-primary">Your wishlist could not be refreshed.</h2>
        <p className="mt-2 text-sm text-muted-foreground">Try again to retrieve current prices and stock.</p>
        <Button className="mt-5" variant="outline" onClick={() => void productsQuery.refetch()} disabled={productsQuery.isFetching}>
          {productsQuery.isFetching ? "Refreshing..." : "Try again"}
        </Button>
      </div>
    );
  }

  const availableProductIds = new Set(productsQuery.data.products.map((product) => product.id));
  const unavailableProductIds = productIds.filter((id) => !availableProductIds.has(id));

  return (
    <>
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
        {productsQuery.data.products.map((product) => {
          const hasDiscount = product.compareAtPricePaise !== null && product.compareAtPricePaise > product.pricePaise;
          const discountPercent = hasDiscount
            ? Math.round(((product.compareAtPricePaise! - product.pricePaise) / product.compareAtPricePaise!) * 100)
            : 0;
          return (
            <article key={product.id} className="grid grid-cols-[5.25rem_1fr] gap-4 rounded-2xl border border-primary/10 bg-white p-3 shadow-sm">
              <Link href={`/products/${product.slug}`} onClick={closeDrawer} className="relative aspect-square overflow-hidden rounded-xl bg-secondary">
                <ProductImage src={product.imageUrl} alt={product.name} fill sizes="84px" className="object-cover" />
              </Link>
              <div className="min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link href={`/products/${product.slug}`} onClick={closeDrawer} className="block truncate text-base font-black text-primary hover:text-primary/70">{product.name}</Link>
                    <p className="mt-0.5 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-muted-foreground">{product.packSizeGrams} g pack</p>
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="size-8 shrink-0 text-muted-foreground hover:bg-red-50 hover:text-red-700"
                    aria-label={`Remove ${product.name} from wishlist`}
                    onClick={() => {
                      removeProduct(product.id);
                      toast.dismiss(product.id);
                      if (productIds.length === 1) closeDrawer();
                    }}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </div>

                <div className="mt-1 flex items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <span className="text-base font-black text-primary">{formatPrice(product.pricePaise)}</span>
                    {hasDiscount && (
                      <del className="text-xs font-semibold text-muted-foreground">{formatPrice(product.compareAtPricePaise!)}</del>
                    )}
                    {hasDiscount && <span className="rounded-full bg-accent/25 px-2.5 py-1 text-[0.65rem] font-black text-primary">Save {discountPercent}%</span>}
                  </div>
                  <ProductCardActions product={product} onAdded={closeDrawer} compact className="w-24 shrink-0" />
                </div>
              </div>
            </article>
          );
        })}

        {unavailableProductIds.map((productId) => (
          <article key={productId} className="flex items-center justify-between gap-3 rounded-2xl border border-red-900/15 bg-red-50 p-4">
            <div><h2 className="text-sm font-black text-red-950">Product unavailable</h2><p className="mt-1 text-xs text-red-900/65">This saved product is no longer available.</p></div>
            <Button type="button" variant="ghost" size="icon" className="size-9 text-red-800 hover:bg-red-100" onClick={() => {
              removeProduct(productId);
              if (productIds.length === 1) closeDrawer();
            }} aria-label="Remove unavailable product"><Trash2 className="size-4" /></Button>
          </article>
        ))}

        <BrowseFlavoursLink prompt="Room for one more?" label="Explore flavours" closeDrawer={closeDrawer} />
      </div>

      <div className="shrink-0 border-t border-primary/10 bg-card p-5 shadow-[0_-12px_35px_rgba(24,61,43,0.08)] sm:p-6">
        {cartCount > 0 ? (
          <Button className="w-full" asChild>
            <Link href="/checkout" onClick={closeDrawer}>
              Continue to checkout
              <ArrowRight className="size-4" />
            </Link>
          </Button>
        ) : (
          <Button className="w-full" onClick={closeDrawer}>Continue shopping</Button>
        )}
      </div>
    </>
  );
}
