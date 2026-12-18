import type { Metadata } from "next";
import Link from "next/link";
import { Check, Clock3, LockKeyhole } from "lucide-react";

import { Button } from "@/components/ui/button";
import { RazorpayPaymentButton } from "@/components/payments/razorpay-payment-button";
import { formatPrice } from "@/lib/format";
import { getOrderConfirmation } from "@/server/checkout/order-service";
import { requireCustomerPage } from "@/server/customer/auth";

export const metadata: Metadata = {
  title: "Order created | BROS MAKHANA",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

type ConfirmationPageProps = {
  params: Promise<{ reference: string }>;
  searchParams: Promise<{ token?: string | string[] }>;
};

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: ConfirmationPageProps) {
  const [{ reference }, query] = await Promise.all([params, searchParams]);
  const token = typeof query.token === "string" ? query.token : "";
  const returnTo = token
    ? `/orders/${encodeURIComponent(reference)}/confirmation?token=${encodeURIComponent(token)}`
    : `/account/orders/${encodeURIComponent(reference)}`;
  const customer = await requireCustomerPage(returnTo);
  const order = token
    ? await getOrderConfirmation(reference, token, customer.authUserId)
    : undefined;

  if (!order) {
    return (
      <section className="bg-secondary px-5 py-14">
        <div className="mx-auto max-w-xl rounded-[2rem] bg-card p-10 text-center shadow-sm">
          <LockKeyhole className="mx-auto size-10 text-primary/40" />
          <h1 className="mt-5 text-3xl font-black text-primary">This order is private.</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">Use the secure confirmation link returned when the order was created.</p>
          <Button className="mt-7" asChild><Link href="/products">Continue shopping</Link></Button>
        </div>
      </section>
    );
  }

  const isExpired = order.status === "expired";
  const isConfirmed = order.status === "confirmed" && order.paymentStatus === "paid";
  const isPaymentReview = order.paymentStatus === "paid" && !isConfirmed;
  return (
    <section className="diagonal-lime relative bg-secondary px-5 py-10 sm:py-12">
      <div className="relative mx-auto max-w-5xl">
        <div className="rounded-[2rem] bg-primary p-7 text-primary-foreground sm:p-10">
          <span className="grid size-14 place-items-center rounded-full bg-accent text-primary">{isExpired ? <Clock3 className="size-6" /> : <Check className="size-6" />}</span>
          <p className="mt-7 text-xs font-black uppercase tracking-[0.18em] text-accent">{isConfirmed ? "Order confirmed" : isPaymentReview ? "Payment needs review" : isExpired ? "Reservation expired" : "Order created"}</p>
          <h1 className="mt-2 font-display text-5xl uppercase leading-none tracking-[-0.045em] sm:text-7xl">Payment {isConfirmed ? "verified" : isPaymentReview ? "under review" : isExpired ? "not received" : "pending"}</h1>
          <p className="mt-5 max-w-2xl text-sm leading-7 text-white/65">{isConfirmed ? "Razorpay confirmed the captured payment and your order is ready for processing." : isPaymentReview ? "Razorpay reports that funds were captured, but this order was not eligible for automatic confirmation. Inventory has not been consumed and the payment is flagged for refund review." : isExpired ? "The temporary stock reservation has been released. An expired order cannot be automatically confirmed." : "Your order is recorded and the items are temporarily reserved. Complete payment before the reservation expires."}</p>
          <div className="mt-7 inline-flex rounded-full bg-white/10 px-4 py-2 font-mono text-sm font-bold text-accent">{order.reference}</div>
        </div>

        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_21rem]">
          <div className="rounded-[2rem] border border-primary/10 bg-card p-6 sm:p-8">
            <h2 className="text-2xl font-black tracking-[-0.035em] text-primary">Purchased items</h2>
            <div className="mt-6 divide-y divide-primary/10">
              {order.items.map((item) => (
                <div key={`${item.productName}-${item.unitPricePaise}`} className="flex justify-between gap-5 py-4 first:pt-0">
                  <div><p className="font-black text-primary">{item.productName}</p><p className="mt-1 text-xs text-muted-foreground">{item.quantity} × {formatPrice(item.unitPricePaise)}</p></div>
                  <p className="font-black text-primary">{formatPrice(item.lineTotalPaise)}</p>
                </div>
              ))}
            </div>
            <div className="mt-3 space-y-3 border-t border-primary/10 pt-5 text-sm">
              <div className="flex justify-between"><span className="text-muted-foreground">Subtotal</span><span className="font-bold">{formatPrice(order.subtotalPaise)}</span></div>
              <div className="flex justify-between"><span className="text-muted-foreground">Shipping</span><span className="font-bold">{order.shippingPaise === 0 ? "Free" : formatPrice(order.shippingPaise)}</span></div>
              <div className="flex justify-between pt-2 text-lg"><span className="font-black text-primary">Total</span><span className="font-black text-primary">{formatPrice(order.totalPaise)}</span></div>
            </div>
          </div>

          <aside className="rounded-[2rem] border border-primary/10 bg-card p-6 sm:p-8">
            <h2 className="text-xl font-black text-primary">Delivery details</h2>
            <div className="mt-5 space-y-1 text-sm leading-6 text-muted-foreground">
              <p className="font-bold text-foreground">{order.customerName}</p>
              <p>{order.customerEmail}</p><p>{order.customerPhone}</p>
              <p className="pt-3">{order.shippingAddress.line1}</p>
              {order.shippingAddress.landmark && <p>Near {order.shippingAddress.landmark}</p>}
              <p>{order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}</p>
              <p>{order.shippingAddress.country}</p>
            </div>
            <div className="mt-6 rounded-2xl bg-secondary p-4 text-xs leading-5 text-primary/70">
              <p className="font-black uppercase tracking-[0.12em] text-primary">Payment status: {order.paymentStatus}</p>
              {!isExpired && <p className="mt-2">Reservation expires at {order.reservationExpiresAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}.</p>}
            </div>
            {order.status === "pending_payment" && order.paymentStatus !== "paid" && (
              <RazorpayPaymentButton
                orderReference={order.reference}
                confirmationToken={token}
              />
            )}
            <Button className="mt-7 w-full" asChild><Link href="/products">Continue shopping</Link></Button>
          </aside>
        </div>
      </div>
    </section>
  );
}
