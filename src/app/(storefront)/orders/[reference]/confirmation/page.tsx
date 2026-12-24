import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Clock3, LockKeyhole, MapPin, Package, ShoppingBag } from "lucide-react";

import { OrderStatus } from "@/components/account/order-status";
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

  const canPay = order.status === "pending_payment" && order.paymentStatus !== "paid";
  const paid = order.paymentStatus === "paid";
  const verified = paid && ["confirmed", "processing", "packed", "shipped", "delivered"].includes(order.status);
  const status = paymentCopy(order.status, order.paymentStatus, verified);

  return (
    <section className="store-page snack-width receipt">
      <header className="receipt-heading">
        <OrderStatus value={order.status === "pending_payment" ? "Order created" : order.status} />
        <h1 className="snack-title">Payment <em>{status.title}</em></h1>
        <p className="max-w-2xl leading-7 text-muted-foreground">{status.message}</p>
      </header>

      <div className="receipt-grid">
        <aside className="receipt-payment">
          <div className="receipt-amount">
            <h2>{canPay ? "Amount due" : verified ? "Amount paid" : "Order total"}</h2>
            <strong>{formatPrice(order.totalPaise)}</strong>
          </div>
          {canPay ? (
            <>
              <div className="receipt-deadline">
                <Clock3 aria-hidden="true" />
                <div>
                  <p>Reserved until</p>
                  <time dateTime={order.reservationExpiresAt.toISOString()}>
                    {order.reservationExpiresAt.toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" })} IST
                  </time>
                </div>
              </div>
              <RazorpayPaymentButton orderReference={order.reference} confirmationToken={token} />
            </>
          ) : (
            <div className="flex items-center justify-between gap-3 py-5 font-bold">
              Payment status <OrderStatus value={order.paymentStatus} />
            </div>
          )}
          <Link href="/account/orders" className="receipt-orders">
            {verified ? <Check /> : <Package />} My orders <ArrowRight />
          </Link>
        </aside>

        <div className="receipt-details">
          <section>
            <h2><ShoppingBag /> Order summary</h2>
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

function paymentCopy(status: string, payment: string, verified: boolean) {
  if (verified) {
    return { title: "completed", message: "We’ve received your payment. Check your orders for delivery updates." };
  }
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
    return { title: "cancelled", message: "This order has been cancelled." };
  }
  return { title: payment, message: "Complete payment before your reservation ends to confirm this order." };
}
