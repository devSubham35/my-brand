"use client";

import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { ProductImage } from "@/components/products/product-image";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useCartDetails } from "@/hooks/use-cart-details";
import { formatPrice } from "@/lib/format";
import { useCartDrawerStore } from "@/stores/cart-drawer-store";
import { MAX_CART_QUANTITY, useCartStore } from "@/stores/cart-store";

export function CartDrawer() {
  const open = useCartDrawerStore((state) => state.open);
  const setOpen = useCartDrawerStore((state) => state.setOpen);
  const returnFocusElement = useCartDrawerStore((state) => state.returnFocusElement);
  const clearReturnFocus = useCartDrawerStore((state) => state.clearReturnFocus);
  const cartCount = useCartStore((state) => state.items.reduce((count, item) => count + item.quantity, 0));
  const updateOpen = (nextOpen: boolean) => {
    if (nextOpen) toast.dismiss();
    setOpen(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={updateOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="relative size-11 text-primary-foreground hover:bg-white/10 hover:text-white lg:size-10 xl:size-11"
          aria-label={`Open shopping bag with ${cartCount} ${cartCount === 1 ? "item" : "items"}`}
        >
          <ShoppingBag className="size-5" />
          {cartCount > 0 && (
            <span suppressHydrationWarning className="absolute right-0.5 top-0.5 grid min-w-5 place-items-center rounded-full border-2 border-primary bg-accent px-1 text-[0.62rem] font-black leading-4 text-primary">
              {cartCount > 9 ? "9+" : cartCount}
            </span>
          )}
        </Button>
      </DialogTrigger>
      <DialogContent
        id="shopping-bag-drawer"
        showCloseButton={false}
        onCloseAutoFocus={(event) => {
          if (!returnFocusElement) return;
          event.preventDefault();
          returnFocusElement.focus();
          clearReturnFocus();
        }}
        className="inset-y-0 right-0 left-auto top-0 h-dvh w-full max-w-[30rem] translate-x-0 translate-y-0 gap-0 overflow-hidden rounded-none border-y-0 border-r-0 border-l border-primary/10 bg-background p-0 shadow-[-24px_0_80px_rgba(10,31,21,0.28)] duration-300 data-[state=closed]:slide-out-to-right data-[state=open]:slide-in-from-right sm:max-w-[30rem]"
      >
        <div className="flex h-full min-h-0 flex-col">
          <div className="flex h-20 shrink-0 items-center justify-between border-b border-white/10 bg-primary px-5 text-primary-foreground sm:px-6">
            <div>
              <DialogTitle className="font-display text-2xl uppercase tracking-[-0.04em] text-white">Your crunch bag</DialogTitle>
              <DialogDescription className="mt-1 text-xs font-bold text-white/55">
                {cartCount} {cartCount === 1 ? "item" : "items"} ready for checkout
              </DialogDescription>
            </div>
            <DialogClose className="grid size-11 place-items-center rounded-lg border border-white/15 text-white transition hover:border-accent hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" aria-label="Close shopping bag">
              <X className="size-5" />
            </DialogClose>
          </div>
          <CartDrawerContents closeDrawer={() => setOpen(false)} />
        </div>
      </DialogContent>
    </Dialog>
  );
}

function CartDrawerContents({ closeDrawer }: { closeDrawer: () => void }) {
  const {
    items,
    setQuantity,
    removeItem,
    productsQuery,
    availableLines,
    unavailableItems,
    canCheckout,
    subtotalPaise,
    hasLocalDetails,
  } = useCartDetails();

  if (items.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <span className="grid size-20 place-items-center rounded-full bg-secondary text-primary"><ShoppingBag className="size-8" /></span>
        <h2 className="mt-6 text-2xl font-black text-primary">Your bag is feeling light.</h2>
        <p className="mt-2 max-w-xs text-sm leading-6 text-muted-foreground">Choose a flavour and give it something crunchy to carry.</p>
        <Button className="mt-7" asChild><Link href="/products" onClick={closeDrawer}>Browse flavours</Link></Button>
      </div>
    );
  }

  if (productsQuery.isPending && !hasLocalDetails) {
    return (
      <div className="flex-1 space-y-4 overflow-hidden p-5" aria-label="Loading shopping bag">
        {Array.from({ length: Math.max(items.length, 2) }, (_, index) => <div key={index} className="h-28 animate-pulse rounded-2xl bg-muted" />)}
      </div>
    );
  }

  if (productsQuery.isError && !hasLocalDetails) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center px-6 text-center">
        <h2 className="text-2xl font-black text-primary">Your bag could not be refreshed.</h2>
        <p className="mt-2 text-sm text-muted-foreground">Try again to retrieve current prices and stock.</p>
        <Button className="mt-5" variant="outline" onClick={() => void productsQuery.refetch()} disabled={productsQuery.isFetching}>{productsQuery.isFetching ? "Refreshing…" : "Try again"}</Button>
      </div>
    );
  }

  return (
    <>
      <div className="themed-scrollbar min-h-0 flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
        {availableLines.map(({ product, quantity }) => {
          const maxQuantity = Math.min(MAX_CART_QUANTITY, product.stockQuantity);
          return (
            <article key={product.id} className="grid grid-cols-[5.25rem_1fr] gap-4 rounded-2xl border border-primary/10 bg-card p-3 shadow-sm">
              <Link href={`/products/${product.slug}`} onClick={closeDrawer} className="relative aspect-square overflow-hidden rounded-xl bg-secondary">
                <ProductImage src={product.imageUrl} alt={product.name} fill sizes="84px" className="object-cover" />
              </Link>
              <div className="min-w-0">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link href={`/products/${product.slug}`} onClick={closeDrawer} className="block truncate text-base font-black text-primary hover:text-primary/70">{product.name}</Link>
                    <p className="mt-0.5 text-[0.65rem] font-bold uppercase tracking-[0.12em] text-muted-foreground">{product.packSizeGrams} g pack</p>
                  </div>
                  <Button type="button" variant="ghost" size="icon" className="size-8 shrink-0 text-muted-foreground hover:text-red-700" aria-label={`Remove ${product.name}`} onClick={() => { removeItem(product.id); toast.success(`${product.name} removed from your bag.`); }}><Trash2 className="size-3.5" /></Button>
                </div>
                <div className="mt-3 flex items-center justify-between gap-3">
                  <div className="flex items-center rounded-lg border border-primary/15">
                    <Button type="button" variant="ghost" size="icon" className="size-8" onClick={() => setQuantity(product.id, quantity - 1)} aria-label={`Decrease ${product.name} quantity`}><Minus className="size-3" /></Button>
                    <span className="w-7 text-center text-xs font-black">{quantity}</span>
                    <Button type="button" variant="ghost" size="icon" className="size-8" onClick={() => setQuantity(product.id, quantity + 1)} disabled={quantity >= maxQuantity} aria-label={`Increase ${product.name} quantity`}><Plus className="size-3" /></Button>
                  </div>
                  <span className="text-sm font-black text-primary">{formatPrice(product.pricePaise * quantity)}</span>
                </div>
                {quantity > product.stockQuantity && <p className="mt-2 text-xs font-bold text-red-700">Only {product.stockQuantity} packs are available.</p>}
              </div>
            </article>
          );
        })}
        {unavailableItems.map((item) => (
          <article key={item.productId} className="flex items-center justify-between gap-3 rounded-2xl border border-red-900/15 bg-red-50 p-4">
            <div><h2 className="text-sm font-black text-red-950">Product unavailable</h2><p className="mt-1 text-xs text-red-900/65">Remove it to continue.</p></div>
            <Button type="button" variant="ghost" size="icon" className="size-9 shrink-0 text-red-900 hover:bg-red-100" aria-label="Remove unavailable item" onClick={() => { removeItem(item.productId); toast.success("Unavailable item removed from your bag."); }}><Trash2 className="size-4" /></Button>
          </article>
        ))}
      </div>
      <div className="shrink-0 border-t border-primary/10 bg-card p-5 shadow-[0_-12px_35px_rgba(24,61,43,0.08)] sm:p-6">
        <div className="flex items-center justify-between"><span className="text-sm font-bold text-muted-foreground">Subtotal</span><span className="text-xl font-black text-primary">{formatPrice(subtotalPaise)}</span></div>
        <p className="mt-2 text-xs leading-5 text-muted-foreground">{productsQuery.isFetching ? "Checking current price and stock…" : productsQuery.isError ? "Saved bag shown. Server validation is required before checkout." : "Taxes and shipping are calculated during checkout."}</p>
        {canCheckout ? (
          <Button variant="lime" size="lg" className="mt-4 w-full" asChild><Link href="/checkout" onClick={closeDrawer}>Continue to checkout</Link></Button>
        ) : productsQuery.isError ? (
          <Button variant="lime" size="lg" className="mt-4 w-full" onClick={() => void productsQuery.refetch()} disabled={productsQuery.isFetching}>{productsQuery.isFetching ? "Refreshing…" : "Retry validation"}</Button>
        ) : (
          <Button variant="lime" size="lg" className="mt-4 w-full" disabled>{productsQuery.isFetching ? "Checking bag…" : "Resolve bag issues"}</Button>
        )}
        <Button variant="ghost" className="mt-2 w-full" onClick={closeDrawer}>Continue shopping</Button>
      </div>
    </>
  );
}
