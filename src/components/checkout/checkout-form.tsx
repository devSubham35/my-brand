"use client";

import { FormButton, InputForm } from "@/components/ui/input-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { ArrowDown, ArrowRight, LoaderCircle, LockKeyhole, MapPin, Pencil, ShoppingBag, Truck, UserRound } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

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

type ApiError = { message?: unknown };

// Drafts can contain incomplete fields. Validate the actual order on submit.
const draftSchema = z.object({
  reference: z.string().nullable(),
  details: z.object({
    fullName: z.string(),
    email: z.string(),
    phone: z.string(),
    postalCode: z.string(),
    state: z.string(),
    city: z.string(),
    address: z.string(),
    landmark: z.string(),
  }),
});

type CheckoutFormProps = {
  customerId: string;
  customerName: string;
  customerEmail: string;
  latestOrder: { reference: string; details: CheckoutDetails } | null;
};

export function CheckoutForm({ customerId, customerName, customerEmail, latestOrder }: CheckoutFormProps) {
  const router = useRouter();
  const items = useCartStore((state) => state.items);
  const clearCart = useCartStore((state) => state.clearCart);
  const [orderError, setOrderError] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState("");
  const productIds = items.map(({ productId }) => productId);
  const productsQuery = useCartProducts(productIds);
  const shippingSettings = productsQuery.data?.shipping;

  const {
    register,
    reset,
    subscribe,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutDetails>({
    resolver: zodResolver(checkoutDetailsSchema),
    defaultValues: latestOrder?.details ?? {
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

  const draftKey = `checkout-draft:${customerId}`;
  const reference = latestOrder?.reference ?? null;
  useEffect(() => {
    try {
      const saved = localStorage.getItem(draftKey);
      if (saved) {
        const draft = draftSchema.safeParse(JSON.parse(saved));
        if (draft.success && draft.data.reference === reference) {
          reset(draft.data.details);
        } else {
          localStorage.removeItem(draftKey);
        }
      }
    } catch {
      // Use the server defaults if browser storage is blocked or corrupted.
    }

    return subscribe({
      formState: { values: true },
      callback: ({ values, type }) => {
        if (type !== "change") return;
        try {
          localStorage.setItem(draftKey, JSON.stringify({ reference, details: values }));
        } catch {
          // Storage failures must never prevent checkout.
        }
      },
    });
  }, [draftKey, reference, reset, subscribe]);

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
    setOrderError("");
    const requestKey = idempotencyKey || crypto.randomUUID();
    if (!idempotencyKey) setIdempotencyKey(requestKey);

    try {
      const order = await checkoutMutation.mutateAsync({ details, requestKey });
      clearCart();
      router.push(
        `/orders/${encodeURIComponent(order.orderReference)}/confirmation?token=${encodeURIComponent(order.confirmationToken)}`,
      );
    } catch (error: unknown) {
      setOrderError(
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
    <InputForm noValidate onSubmit={onSubmit} className="checkout-grid">
      <FormControls disabled={isSubmitting}>
        {currentSummaryStatus === "ready" && !hasCartIssue && (
          <a href="#order-summary" className="flex items-center gap-2 rounded-2xl bg-secondary px-5 py-3 text-sm font-bold min-[960px]:hidden">
            <ShoppingBag className="size-4" /> View order summary
            <strong className="ml-auto">{formatPrice(subtotalPaise + shippingPaise)}</strong>
            <ArrowDown className="size-4" />
          </a>
        )}
        <div className="checkout-details">
          <section>
            <h2><UserRound /> Contact details</h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label><span>Full name</span><Input autoComplete="name" placeholder="Enter your full name" className={inputClassName} required {...register("fullName")} />{errors.fullName && <p className="mt-1.5 text-xs font-bold text-red-700">{errors.fullName.message}</p>}</label>
              <label><span>Mobile number</span><Input type="tel" inputMode="numeric" autoComplete="tel" placeholder="10-digit mobile number" className={inputClassName} required {...register("phone")} />{errors.phone && <p className="mt-1.5 text-xs font-bold text-red-700">{errors.phone.message}</p>}</label>
              <label className="sm:col-span-2">
                <span>Email for this order</span>
                <Input type="email" autoComplete="email" placeholder="Enter email address" className={inputClassName} required {...register("email")} />
                {errors.email && <p className="mt-1.5 text-xs font-bold text-red-700">{errors.email.message}</p>}
              </label>
            </div>
          </section>
          <section>
            <h2><MapPin /> Delivery address</h2>
            <div className="grid gap-4">
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                <label><span>PIN code</span><Input inputMode="numeric" autoComplete="postal-code" placeholder="6-digit PIN" className={inputClassName} required {...register("postalCode")} />{errors.postalCode && <p className="mt-1.5 text-xs font-bold text-red-700">{errors.postalCode.message}</p>}</label>
                <label><span>City</span><Input autoComplete="address-level2" placeholder="Enter your city" className={inputClassName} required {...register("city")} />{errors.city && <p className="mt-1.5 text-xs font-bold text-red-700">{errors.city.message}</p>}</label>
                <label className="col-span-2 sm:col-span-1"><span>State</span><Input autoComplete="address-level1" placeholder="Enter your state" className={inputClassName} required {...register("state")} />{errors.state && <p className="mt-1.5 text-xs font-bold text-red-700">{errors.state.message}</p>}</label>
              </div>
              <label><span>Full delivery address</span><Textarea rows={2} autoComplete="street-address" placeholder="House number, street, area and locality" className="mt-2 h-24 field-sizing-fixed resize-none overflow-y-auto rounded-xl border-primary/15 bg-white px-4 py-3 focus-visible:border-primary focus-visible:ring-accent/40" required {...register("address")} />{errors.address && <p className="mt-1.5 text-xs font-bold text-red-700">{errors.address.message}</p>}</label>
              <label><span>Landmark <span className="font-medium normal-case tracking-normal text-muted-foreground">(optional)</span></span><Input placeholder="Nearby landmark" className={inputClassName} {...register("landmark")} />{errors.landmark && <p className="mt-1.5 text-xs font-bold text-red-700">{errors.landmark.message}</p>}</label>
            </div>
          </section>
        </div>

        <aside id="order-summary" className="checkout-summary scroll-mt-24">
          <div className="checkout-banner">
            <h2>Order summary</h2>
            <OpenCartButton><Pencil aria-hidden="true" className="size-3.5" /> Edit bag</OpenCartButton>
          </div>
          {currentSummaryStatus === "loading" && <div className="mt-6 space-y-3"><div className="h-20 animate-pulse rounded-2xl bg-white/10" /><div className="h-20 animate-pulse rounded-2xl bg-white/10" /></div>}
          {currentSummaryStatus === "error" && <div className="mt-6 rounded-xl bg-red-100 p-4 text-sm font-bold text-red-900"><p>The order summary could not be refreshed.</p><Button type="button" size="sm" variant="outline" className="mt-3" onClick={() => void productsQuery.refetch()} disabled={productsQuery.isFetching}>{productsQuery.isFetching ? "Refreshing…" : "Try again"}</Button></div>}
          {currentSummaryStatus === "ready" && (
            <div className="mt-6 space-y-4">
              {lines.map(({ product, quantity }) => (
                <div key={product.id} className="flex items-center gap-3">
                  <div className="relative size-16 shrink-0 overflow-hidden rounded-xl bg-secondary"><ProductImage src={product.imageUrl} alt={`${product.name} product`} fill sizes="64px" className="object-cover" /></div>
                  <div className="min-w-0 flex-1"><p className="text-base font-extrabold">{product.name}</p><p className="mt-1 text-sm text-white/80">{product.packSizeGrams} g · {quantity} × {formatPrice(product.pricePaise)}</p></div>
                  <p className="text-sm font-black">{formatPrice(product.pricePaise * quantity)}</p>
                </div>
              ))}
            </div>
          )}
          {currentSummaryStatus === "ready" && (
            <>
              {shippingSettings && !hasCartIssue && (
                <div className="shipping-note">
                  <Truck aria-hidden="true" className="size-5 shrink-0" />
                  {shippingPaise === 0
                    ? "Your order qualifies for free shipping!"
                    : `Add ${formatPrice(shippingSettings.freeShippingThresholdPaise - subtotalPaise)} more for free shipping.`}
                </div>
              )}
              <dl className="checkout-totals">
                <div><dt>Subtotal</dt><dd>{formatPrice(subtotalPaise)}</dd></div>
                <div><dt>Shipping</dt><dd>{shippingPaise === 0 ? "Free" : formatPrice(shippingPaise)}</dd></div>
                <div><dt>Total</dt><dd>{formatPrice(subtotalPaise + shippingPaise)}</dd></div>
              </dl>
            </>
          )}
          {currentSummaryStatus === "ready" && hasCartIssue && <p className="mt-5 rounded-xl bg-red-100 p-3 text-xs font-bold leading-5 text-red-900">Your bag contains an unavailable item or quantity. Return to your bag to update it.</p>}
          {orderError && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-900">{orderError}</p>}
          <FormButton type="submit" variant="lime" size="lg" className="mt-6 w-full" disabled={isSubmitting || currentSummaryStatus !== "ready" || hasCartIssue || items.length === 0}>
            {isSubmitting ? <><LoaderCircle className="size-4 animate-spin" />Creating order…</> : <>Create order <ArrowRight className="size-4" /></>}
          </FormButton>
          <p className="mt-4 text-center text-sm font-bold"><LockKeyhole className="mr-1 inline size-4" /> Payment is on the next step.</p>
          <p className="mt-2 text-center text-xs leading-5 text-white/75">We verify your total and reserve your items when you create the order.</p>
        </aside>
      </FormControls>
    </InputForm>
  );
}
