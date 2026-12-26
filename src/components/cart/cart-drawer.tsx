"use client";

import { ArrowLeft, ArrowRight, BadgePercent, Info, Minus, Plus, ReceiptText, ShoppingBag, Truck } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

import { BrowseFlavoursLink } from "@/components/products/browse-flavours-link";
import { ProductImage } from "@/components/products/product-image";
import { RemoveCartItemButton } from "@/components/cart/remove-cart-item-button";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useCartDetails } from "@/hooks/use-cart-details";
import { formatPrice } from "@/lib/format";
import { calculateShippingPaise, STANDARD_SHIPPING_PAISE } from "@/lib/shipping";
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
          <div className="flex h-20 shrink-0 items-center gap-3 border-b border-white/10 bg-primary px-4 text-primary-foreground sm:px-5">
            <DialogClose className="grid size-10 shrink-0 place-items-center rounded-lg text-white transition hover:bg-white/10 hover:text-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent" aria-label="Close shopping bag">
              <ArrowLeft className="size-5" />
            </DialogClose>
            <div>
              <DialogTitle className="font-display text-2xl uppercase tracking-[-0.04em] text-white">Your crunch bag</DialogTitle>
              <DialogDescription className="mt-1 text-xs font-bold text-white/55">
                {cartCount} {cartCount === 1 ? "item" : "items"} ready for checkout
              </DialogDescription>
            </div>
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
  const shippingPaise = calculateShippingPaise(subtotalPaise, productsQuery.data?.shipping);
  const totalPaise = subtotalPaise + shippingPaise;
  const standardShippingPaise = productsQuery.data?.shipping.standardShippingPaise ?? STANDARD_SHIPPING_PAISE;
  const totalSavingsPaise = availableLines.reduce((total, { product, quantity }) => {
    if (typeof product.compareAtPricePaise !== "number" || product.compareAtPricePaise <= product.pricePaise) return total;
    return total + (product.compareAtPricePaise - product.pricePaise) * quantity;
  }, 0);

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
      {totalSavingsPaise > 0 && (
        <div className="savings-banner flex w-full shrink-0 items-center justify-between gap-4">
          <span className="flex items-center gap-2 text-sm font-black"><BadgePercent className="size-4.5" />Your total savings</span>
          <strong className="text-base font-black">{formatPrice(totalSavingsPaise)}</strong>
        </div>
      )}
      <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">
        {availableLines.map(({ product, quantity }) => {
          const maxQuantity = Math.min(MAX_CART_QUANTITY, product.stockQuantity);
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
                </div>
                <div className="mt-1 flex items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5">
                    <span className="text-base font-black text-primary">{formatPrice(product.pricePaise)}</span>
                    {hasDiscount && <del className="text-xs font-semibold text-muted-foreground">{formatPrice(product.compareAtPricePaise!)}</del>}
                    {hasDiscount && <span className="rounded-full bg-accent/25 px-2.5 py-1 text-[0.65rem] font-black text-primary">Save {discountPercent}%</span>}
                  </div>
                  <div className="flex h-9 w-24 items-center rounded-full bg-secondary px-1">
                    <Button type="button" variant="ghost" size="icon" className="h-full w-7 shrink-0 rounded-full px-0 text-primary hover:bg-transparent hover:text-primary" onClick={() => {
                      setQuantity(product.id, quantity - 1);
                      if (quantity === 1 && items.length === 1) closeDrawer();
                    }} aria-label={`Decrease ${product.name} quantity`}><Minus className="size-3" /></Button>
                    <span className="min-w-0 flex-1 text-center text-sm font-black text-primary">{quantity}</span>
                    <Button type="button" variant="ghost" size="icon" className="h-full w-7 shrink-0 rounded-full px-0 text-primary hover:bg-transparent hover:text-primary disabled:text-primary/30 disabled:opacity-100" onClick={() => setQuantity(product.id, quantity + 1)} disabled={quantity >= maxQuantity} aria-label={`Increase ${product.name} quantity`}><Plus className="size-3" /></Button>
                  </div>
                </div>
                {quantity > product.stockQuantity && <p className="mt-2 text-xs font-bold text-red-700">Only {product.stockQuantity} packs are available.</p>}
              </div>
            </article>
          );
        })}
        {unavailableItems.map((item) => (
          <article key={item.productId} className="flex items-center justify-between gap-3 rounded-2xl border border-red-900/15 bg-red-50 p-4">
            <div><h2 className="text-sm font-black text-red-950">Product unavailable</h2><p className="mt-1 text-xs text-red-900/65">Remove it to continue.</p></div>
            <RemoveCartItemButton productName="Unavailable item" size="default" onRemove={() => {
              removeItem(item.productId);
              if (items.length === 1) closeDrawer();
            }} className="text-red-900 hover:bg-red-100" />
          </article>
        ))}

        <BrowseFlavoursLink prompt="Craving another flavour?" label="Continue shopping" closeDrawer={closeDrawer} />

        <section className="rounded-2xl border border-primary/10 bg-white p-4 shadow-sm" aria-labelledby="cart-bill-details">
          <h2 id="cart-bill-details" className="flex items-center gap-2 text-sm font-black text-primary"><ReceiptText className="size-4 text-primary/55" />Bill details</h2>
          <dl className="mt-3 space-y-2.5 text-sm">
            <div className="flex items-center justify-between gap-4">
              <dt className="flex items-center gap-2 text-muted-foreground">
                Items total
                {totalSavingsPaise > 0 && <span className="rounded-full bg-accent/20 px-2 py-1 text-[0.6rem] font-black text-primary">Saved {formatPrice(totalSavingsPaise)}</span>}
              </dt>
              <dd className="flex items-center gap-2">
                {totalSavingsPaise > 0 && <del className="text-xs font-semibold text-muted-foreground">{formatPrice(subtotalPaise + totalSavingsPaise)}</del>}
                <strong className="font-black text-primary">{formatPrice(subtotalPaise)}</strong>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="flex items-center gap-1.5 text-muted-foreground"><Truck className="size-3.5" />Delivery charge</dt>
              <dd className="flex items-center gap-2">
                {shippingPaise === 0 && standardShippingPaise > 0 && <del className="text-xs font-semibold text-muted-foreground">{formatPrice(standardShippingPaise)}</del>}
                <strong className={shippingPaise === 0 ? "font-black text-emerald-700" : "font-bold text-primary"}>{shippingPaise === 0 ? "Free" : formatPrice(shippingPaise)}</strong>
              </dd>
            </div>
            <div className="flex items-center justify-between gap-4">
              <dt className="text-muted-foreground">Handling charge</dt>
              <dd className="font-black text-emerald-700">Free</dd>
            </div>
            <div className="flex items-center justify-between gap-4 border-t border-primary/10 pt-3">
              <dt className="font-black text-primary">Grand total</dt>
              <dd className="text-base font-black text-primary">{formatPrice(totalPaise)}</dd>
            </div>
          </dl>
        </section>

        <section className="rounded-2xl border border-primary/10 bg-white p-4 shadow-sm" aria-labelledby="cart-cancellation-policy">
          <h2 id="cart-cancellation-policy" className="flex items-center gap-2 text-sm font-black text-primary"><Info className="size-4 text-primary/55" />Cancellation policy</h2>
          <p className="mt-2 text-xs leading-5 text-muted-foreground">Cancellation eligibility depends on the order status. Review the policy before placing your order.</p>
          <Link href="/returns-refunds" onClick={closeDrawer} className="mt-2 inline-flex text-xs font-black text-primary underline decoration-primary/25 underline-offset-4 hover:decoration-primary">Read returns &amp; refunds policy</Link>
        </section>
      </div>
      <div className="shrink-0 border-t border-primary/10 bg-card p-5 shadow-[0_-12px_35px_rgba(24,61,43,0.08)] sm:p-6">
        {canCheckout ? (
          <Button size="lg" className="h-16 w-full justify-between rounded-xl px-5" asChild>
            <Link href="/checkout" onClick={closeDrawer}>
              <span className="flex flex-col items-start leading-none"><strong className="text-lg">{formatPrice(totalPaise)}</strong><span className="mt-1 text-[0.6rem] font-black uppercase tracking-[0.14em] text-white/55">Total</span></span>
              <span className="flex items-center gap-2">Continue to checkout<ArrowRight className="size-4" /></span>
            </Link>
          </Button>
        ) : productsQuery.isError ? (
          <Button size="lg" className="h-16 w-full justify-between rounded-xl px-5" onClick={() => void productsQuery.refetch()} disabled={productsQuery.isFetching}>
            <span className="flex flex-col items-start leading-none"><strong className="text-lg">{formatPrice(totalPaise)}</strong><span className="mt-1 text-[0.6rem] font-black uppercase tracking-[0.14em] text-white/55">Total</span></span>
            <span className="flex items-center gap-2">{productsQuery.isFetching ? "Refreshing..." : "Retry validation"}<ArrowRight className="size-4" /></span>
          </Button>
        ) : (
          <Button size="lg" className="h-16 w-full justify-between rounded-xl px-5" disabled>
            <span className="flex flex-col items-start leading-none"><strong className="text-lg">{formatPrice(totalPaise)}</strong><span className="mt-1 text-[0.6rem] font-black uppercase tracking-[0.14em] text-white/55">Total</span></span>
            <span>{productsQuery.isFetching ? "Checking bag..." : "Resolve bag issues"}</span>
          </Button>
        )}
      </div>
    </>
  );
}
