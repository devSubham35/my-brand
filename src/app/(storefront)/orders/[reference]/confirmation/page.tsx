import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BadgeCheck, LockKeyhole, MapPin, Package, ShoppingBag, Zap } from "lucide-react";

import { OrderStatus } from "@/components/account/order-status";
import { Button } from "@/components/ui/button";
import { RazorpayPaymentButton } from "@/components/payments/razorpay-payment-button";
import { ReceiptBanner } from "@/components/checkout/receipt-banner";
import { formatPrice } from "@/lib/format";
import { getOrderConfirmation } from "@/server/checkout/order-service";
import { requireCustomerPage } from "@/server/customer/auth";

export const metadata: Metadata = {
  title: "Order status | BROS MAKHANA",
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
      <section className="store-page snack-width purchase-page">
        <div className="mx-auto max-w-xl rounded-[2rem] bg-card p-10 text-center shadow-sm">
          <LockKeyhole className="mx-auto size-10 text-primary/40" />
          <h1 className="snack-title mt-5">This order is private.</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">Use the secure confirmation link returned when the order was created.</p>
          <Button className="mt-7" asChild><Link href="/products">Continue shopping</Link></Button>
        </div>
      </section>
    );
  }

  const canPay = order.status === "pending_payment" && ["pending", "failed"].includes(order.paymentStatus);
  const cancelled = order.status === "cancelled";
  const paid = order.paymentStatus === "paid";
  const verified = paid && ["confirmed", "processing", "packed", "shipped", "delivered"].includes(order.status);
  const status = paymentCopy(order.status, order.paymentStatus);

  return (
    <section className="store-page snack-width receipt">
      {verified || (canPay && order.paymentStatus === "pending") ? (
        <ReceiptBanner key={order.paymentStatus} paid={verified} />
      ) : (
        <header className="receipt-heading">
          <OrderStatus value={order.status === "pending_payment" ? "Order created" : order.status} />
          <h1 className="snack-title">{cancelled ? "Order" : "Payment"} <em>{cancelled ? "cancelled" : status.title}</em></h1>
          <p className="max-w-2xl leading-7 text-muted-foreground">{status.message}</p>
        </header>
      )}

      <div className="receipt-grid">
        <aside className="receipt-payment" data-paid={verified}>
          <div className="receipt-amount">
            <div>
              <h2>{canPay ? "Amount due" : verified ? "Amount paid" : "Order total"}</h2>
              <strong>{formatPrice(order.totalPaise)}</strong>
            </div>
            <span className="receipt-stamp" aria-hidden="true">
              {verified ? <BadgeCheck /> : canPay ? <Zap /> : <ShoppingBag />}
            </span>
          </div>
          {canPay ? (
            <RazorpayPaymentButton
              orderReference={order.reference}
              confirmationToken={token}
              createdAt={order.createdAt.getTime()}
              expiresAt={order.reservationExpiresAt.getTime()}
              deadlineLabel={order.reservationExpiresAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })}
            />
          ) : (
            <div className="flex items-center justify-between gap-3 py-5 font-bold">
              {verified || cancelled ? "Order status" : "Payment status"} <OrderStatus value={verified || cancelled ? order.status : order.paymentStatus} />
            </div>
          )}
          {verified && (
            <Button asChild variant="lime" className="receipt-action w-full">
              <Link href={`/account/orders/${encodeURIComponent(order.reference)}`}>View order details <ArrowRight className="size-4" /></Link>
            </Button>
          )}
          <Link href="/account/orders" className="receipt-orders">
            <Package /> My orders <ArrowRight />
          </Link>
        </aside>

        <div className="receipt-details">
          <section>
            <h2><ShoppingBag /> Order summary</h2>
            <p className="mt-3 text-xs font-semibold tracking-wide text-muted-foreground">Order #{order.reference}</p>
            <ul className="divide-y divide-primary/10">
              {order.items.map((item) => (
                <li key={`${item.productName}-${item.unitPricePaise}`} className="flex items-center justify-between gap-5 py-5">
                  <div>
                    <p className="font-extrabold">{item.productName}</p>
                    <p className="mt-1 text-sm text-muted-foreground">{item.quantity} × {formatPrice(item.unitPricePaise)}</p>
                  </div>
                  <strong>{formatPrice(item.lineTotalPaise)}</strong>
                </li>
              ))}
            </ul>
            <dl className="receipt-totals">
              <div><dt>Subtotal</dt><dd>{formatPrice(order.subtotalPaise)}</dd></div>
              <div><dt>Shipping</dt><dd>{order.shippingPaise === 0 ? "Free" : formatPrice(order.shippingPaise)}</dd></div>
              <div><dt>Total</dt><dd>{formatPrice(order.totalPaise)}</dd></div>
            </dl>
          </section>
          <section>
            <h2><MapPin /> Delivery details</h2>
            <div className="mt-5 grid gap-4 text-sm leading-6 text-muted-foreground sm:grid-cols-2">
              <div>
                <p className="font-extrabold text-primary">{order.customerName}</p>
                <p>{order.customerEmail}</p>
                <p>{order.customerPhone}</p>
              </div>
              <address className="not-italic">
                <p>{order.shippingAddress.line1}</p>
                {order.shippingAddress.landmark && <p>Near {order.shippingAddress.landmark}</p>}
                <p>{order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}</p>
                <p>{order.shippingAddress.country}</p>
              </address>
            </div>
          </section>
        </div>
      </div>
      <Link className="snack-link mt-8" href="/products">Continue shopping <ArrowRight /></Link>
    </section>
  );
}

function paymentCopy(status: string, payment: string) {
  if (payment === "paid") {
    return { title: "under review", message: "Your payment was received, but the order couldn’t be confirmed automatically. It’s flagged for refund review." };
  }
  if (payment === "refunded") {
    return { title: "refunded", message: "Your payment has been refunded." };
  }
  if (status === "expired") {
    return { title: "expired", message: "Your reservation has ended. You can place a new order if the items are still available." };
  }
  if (status === "cancelled") {
    return { title: "cancelled", message: "Your reserved items have been released." };
  }
  return { title: payment, message: "Complete payment before your reservation ends to confirm this order." };
}
