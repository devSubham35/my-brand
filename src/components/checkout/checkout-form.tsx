"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { ArrowRight, LoaderCircle, LockKeyhole, ShoppingBag } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { OpenCartButton } from "@/components/cart/open-cart-button";
import { FormControls } from "@/components/ui/form-controls";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ProductImage } from "@/components/products/product-image";
import { useCartProducts } from "@/hooks/use-cart-products";
import {
  checkoutDetailsSchema,
  checkoutResponseSchema,
  type CheckoutDetails,
} from "@/lib/checkout-contract";
import { formatPrice } from "@/lib/format";
import { calculateShippingPaise } from "@/lib/shipping";
import { useCartStore } from "@/stores/cart-store";

const inputClassName =
  "mt-2 h-12 rounded-xl border-primary/15 bg-white px-4 focus-visible:border-primary focus-visible:ring-accent/40";
const labelClassName = "text-xs font-black uppercase tracking-[0.12em] text-primary/70";

type ApiError = { message?: unknown };

export function CheckoutForm({ customerName, customerEmail }: { customerName: string; customerEmail: string }) {
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clearCart);
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const productIds = items.map(({ productId }) => productId);
  const productsQuery = useCartProducts(productIds);
  const shippingSettings = productsQuery.data?.shipping;

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutDetails>({
    resolver: zodResolver(checkoutDetailsSchema),
    defaultValues: {
      fullName: customerName,
      email: customerEmail,
      phone: "",
      postalCode: "",
      state: "",
      city: "",
      address: "",
      landmark: "",
    },
  });

  const productMap = useMemo(
    () => new Map((productsQuery.data?.products ?? []).map((product) => [product.id, product])),
    [productsQuery.data?.products],
  );
  const lines = items.flatMap((item) => {
    const product = productMap.get(item.productId);
    return product ? [{ ...item, product }] : [];
  });
  const subtotalPaise = lines.reduce(
    (total, line) => total + line.product.pricePaise * line.quantity,
    0,
  );
  const shippingPaise = calculateShippingPaise(subtotalPaise, shippingSettings);
  const hasCartIssue =
    lines.length !== items.length ||
    lines.some(({ product, quantity }) => quantity > product.stockQuantity);
  const currentSummaryStatus = productIds.length === 0
    ? "ready"
    : productsQuery.isPending
      ? "loading"
      : productsQuery.isError
        ? "error"
        : "ready";

  const checkoutMutation = useMutation({
    mutationFn: async ({ details, requestKey }: { details: CheckoutDetails; requestKey: string }) => {
      const response = await fetch("/api/checkout", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "idempotency-key": requestKey,
        },
        body: JSON.stringify({ ...details, items }),
      });
      const payload: unknown = await response.json();
      if (!response.ok) {
        const apiError = payload as ApiError;
        throw new Error(typeof apiError.message === "string" ? apiError.message : "We could not create your order.");
      }
      return checkoutResponseSchema.parse(payload);
    },
  });

  const onSubmit = handleSubmit(async (details) => {
    if (items.length === 0 || hasCartIssue || currentSummaryStatus !== "ready") return;
    const requestKey = idempotencyKey || crypto.randomUUID();
    if (!idempotencyKey) setIdempotencyKey(requestKey);

    try {
      const order = await checkoutMutation.mutateAsync({ details, requestKey });
      clearCart();
      toast.success("Order created successfully.");
      router.push(
        `/orders/${encodeURIComponent(order.orderReference)}/confirmation?token=${encodeURIComponent(order.confirmationToken)}`,
      );
    } catch (error: unknown) {
      toast.error(
        error instanceof Error
          ? error.message
          : "We could not create your order. No payment was taken.",
      );
    }
  });

  if (currentSummaryStatus === "ready" && items.length === 0) {
    return (
      <div className="rounded-[2rem] bg-card px-6 py-12 text-center shadow-sm">
        <ShoppingBag className="mx-auto size-10 text-primary/35" />
        <h2 className="mt-5 text-2xl font-black text-primary">Your bag is empty.</h2>
        <p className="mt-2 text-sm text-muted-foreground">Add a flavour before heading to checkout.</p>
        <Button className="mt-7" asChild><Link href="/products">Browse flavours</Link></Button>
      </div>
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="grid gap-6 lg:grid-cols-[1fr_24rem] lg:items-start">
      <FormControls disabled={isSubmitting}>
      <section className="rounded-[2rem] border border-primary/10 bg-card p-6 shadow-sm sm:p-9">
        <div className="flex items-center gap-3">
          <span className="grid size-11 place-items-center rounded-full bg-secondary text-primary"><LockKeyhole className="size-5" /></span>
          <div>
            <p className="text-xs font-black uppercase tracking-[0.16em] text-primary/50">Secure checkout</p>
            <h2 className="text-2xl font-black tracking-[-0.035em] text-primary">Delivery details</h2>
          </div>
        </div>

        <div className="mt-8 grid gap-5 sm:grid-cols-2">
          <label className="sm:col-span-2"><span className={labelClassName}>Full name</span><Input autoComplete="name" placeholder="Enter your full name" className={inputClassName} {...register("fullName")} />{errors.fullName && <p className="mt-1.5 text-xs font-bold text-red-700">{errors.fullName.message}</p>}</label>
          <label><span className={labelClassName}>Account email</span><Input type="email" autoComplete="email" placeholder="Your account email" readOnly className={`${inputClassName} bg-secondary/60`} {...register("email")} />{errors.email && <p className="mt-1.5 text-xs font-bold text-red-700">{errors.email.message}</p>}</label>
          <label><span className={labelClassName}>Mobile number</span><Input type="tel" inputMode="numeric" autoComplete="tel" placeholder="Enter your 10-digit mobile number" className={inputClassName} {...register("phone")} />{errors.phone && <p className="mt-1.5 text-xs font-bold text-red-700">{errors.phone.message}</p>}</label>
          <label><span className={labelClassName}>PIN code</span><Input inputMode="numeric" autoComplete="postal-code" placeholder="Enter your 6-digit PIN code" className={inputClassName} {...register("postalCode")} />{errors.postalCode && <p className="mt-1.5 text-xs font-bold text-red-700">{errors.postalCode.message}</p>}</label>
          <label><span className={labelClassName}>City</span><Input autoComplete="address-level2" placeholder="Enter your city" className={inputClassName} {...register("city")} />{errors.city && <p className="mt-1.5 text-xs font-bold text-red-700">{errors.city.message}</p>}</label>
          <label className="sm:col-span-2"><span className={labelClassName}>State</span><Input autoComplete="address-level1" placeholder="Enter your state" className={inputClassName} {...register("state")} />{errors.state && <p className="mt-1.5 text-xs font-bold text-red-700">{errors.state.message}</p>}</label>
          <label className="sm:col-span-2"><span className={labelClassName}>Full delivery address</span><Textarea rows={4} autoComplete="street-address" placeholder="House number, street, area and locality" className="mt-2 resize-none rounded-xl border-primary/15 bg-white px-4 py-3 focus-visible:border-primary focus-visible:ring-accent/40" {...register("address")} />{errors.address && <p className="mt-1.5 text-xs font-bold text-red-700">{errors.address.message}</p>}</label>
          <label className="sm:col-span-2"><span className={labelClassName}>Landmark <span className="font-medium normal-case tracking-normal text-muted-foreground">(optional)</span></span><Input placeholder="Nearby landmark (optional)" className={inputClassName} {...register("landmark")} />{errors.landmark && <p className="mt-1.5 text-xs font-bold text-red-700">{errors.landmark.message}</p>}</label>
        </div>
      </section>

      <aside className="rounded-[2rem] bg-primary p-6 text-primary-foreground lg:sticky lg:top-28 sm:p-7">
        <p className="text-xs font-black uppercase tracking-[0.18em] text-accent">Order summary</p>
        {currentSummaryStatus === "loading" && <div className="mt-6 space-y-3"><div className="h-20 animate-pulse rounded-2xl bg-white/10" /><div className="h-20 animate-pulse rounded-2xl bg-white/10" /></div>}
        {currentSummaryStatus === "error" && <div className="mt-6 rounded-xl bg-red-100 p-4 text-sm font-bold text-red-900"><p>The order summary could not be refreshed.</p><Button type="button" size="sm" variant="outline" className="mt-3" onClick={() => void productsQuery.refetch()} disabled={productsQuery.isFetching}>{productsQuery.isFetching ? "Refreshing…" : "Try again"}</Button></div>}
        {currentSummaryStatus === "ready" && (
          <div className="mt-6 space-y-4">
            {lines.map(({ product, quantity }) => (
              <div key={product.id} className="flex gap-3">
                <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-secondary"><ProductImage src={product.imageUrl} alt={`${product.name} product`} fill sizes="64px" className="object-cover" /></div>
                <div className="min-w-0 flex-1"><p className="truncate text-sm font-black">{product.name}</p><p className="mt-1 text-xs text-white/55">{quantity} × {formatPrice(product.pricePaise)}</p></div>
                <p className="text-sm font-black">{formatPrice(product.pricePaise * quantity)}</p>
              </div>
            ))}
          </div>
        )}
        <div className="mt-7 space-y-3 border-t border-white/15 pt-5 text-sm">
          <div className="flex justify-between"><span className="text-white/60">Subtotal</span><span className="font-black">{formatPrice(subtotalPaise)}</span></div>
          <div className="flex justify-between"><span className="text-white/60">Shipping</span><span className="font-black">{shippingPaise === 0 ? "Free" : formatPrice(shippingPaise)}</span></div>
          <div className="flex justify-between border-t border-white/15 pt-4 text-lg"><span className="font-black">Total</span><span className="font-black text-accent">{formatPrice(subtotalPaise + shippingPaise)}</span></div>
        </div>
        {hasCartIssue && <p className="mt-5 rounded-xl bg-red-100 p-3 text-xs font-bold leading-5 text-red-900">Your bag contains an unavailable item or quantity. Return to your bag to update it.</p>}
        <Button type="submit" variant="lime" size="lg" className="mt-6 w-full" disabled={isSubmitting || currentSummaryStatus !== "ready" || hasCartIssue || items.length === 0}>
          {isSubmitting ? <><LoaderCircle className="size-4 animate-spin" />Creating order…</> : <>Create order <ArrowRight className="size-4" /></>}
        </Button>
        <p className="mt-5 text-center text-[0.7rem] leading-5 text-white/50">No payment is taken now. Prices, stock and shipping are verified again on the server.</p>
        <OpenCartButton className="mt-4 block w-full text-center text-xs font-bold text-white/65 hover:text-white">Return to bag</OpenCartButton>
      </aside>
      </FormControls>
    </form>
  );
}
