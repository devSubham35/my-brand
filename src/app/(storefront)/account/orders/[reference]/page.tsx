import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { orderHistory, type HistoryQuery } from "@/lib/order-history";
import { OrderProgress } from "@/components/account/order-progress";
import { OrderStatus } from "@/components/account/order-status";
import { formatPrice } from "@/lib/format";
import { getCustomerOrder } from "@/server/customer/account-service";
import { requireCustomerPage } from "@/server/customer/auth";

export const metadata: Metadata = { title: "Order details", robots: { index: false, follow: false } };

export default async function CustomerOrderPage({ params, searchParams }: { params: Promise<{ reference: string }>; searchParams: Promise<HistoryQuery> }) {
  const { search } = orderHistory(await searchParams);
  const { reference } = await params;
  const customer = await requireCustomerPage(`/account/orders/${encodeURIComponent(reference)}${search()}`);
  const order = await getCustomerOrder(customer.authUserId, reference);
  if (!order) notFound();
  return (
    <div>
      <Link
        href={"/account/orders" + search()}
        className="group mb-4 inline-flex min-h-11 items-center gap-2 rounded-full text-sm font-extrabold text-primary hover:underline focus-visible:outline-2 focus-visible:outline-offset-4"
      >
        <ArrowLeft aria-hidden="true" className="size-5 motion-safe:transition-transform motion-safe:group-hover:-translate-x-1" />
        Back to my orders
      </Link>
      <p className="text-xs font-black uppercase tracking-[0.18em] text-primary/45">Order details</p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <h1 className="break-all font-mono text-xl font-black text-primary sm:text-3xl">{order.reference}</h1>
        <div className="flex items-center gap-2 text-sm font-bold">Payment <OrderStatus value={order.paymentStatus} /></div>
      </div>
      <section className="mt-6 rounded-3xl border border-primary/15 bg-card py-1" aria-label="Order tracking">
        <OrderProgress status={order.status} />
      </section>
      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_22rem]"><section className="rounded-[2rem] border border-primary/10 bg-card p-6 sm:p-8"><h2 className="text-2xl font-black text-primary">Items</h2><div className="mt-6 divide-y divide-primary/10">{order.items.map((item) => <div key={`${item.productName}-${item.unitPricePaise}`} className="flex justify-between gap-4 py-4 first:pt-0"><div><p className="font-black text-primary">{item.productName}</p><p className="mt-1 text-xs text-muted-foreground">{item.quantity} × {formatPrice(item.unitPricePaise)}</p></div><p className="font-black text-primary">{formatPrice(item.lineTotalPaise)}</p></div>)}</div><div className="mt-4 space-y-3 border-t border-primary/10 pt-5 text-sm"><div className="flex justify-between"><span>Subtotal</span><strong>{formatPrice(order.subtotalPaise)}</strong></div><div className="flex justify-between"><span>Shipping</span><strong>{order.shippingPaise ? formatPrice(order.shippingPaise) : "Free"}</strong></div><div className="flex justify-between text-lg text-primary"><strong>Total</strong><strong>{formatPrice(order.totalPaise)}</strong></div></div></section><section className="rounded-[2rem] border border-primary/10 bg-card p-6"><h2 className="text-xl font-black text-primary">Delivery</h2><div className="mt-4 text-sm leading-6 text-muted-foreground"><p className="font-bold text-foreground">{order.customerName}</p><p>{order.customerEmail}</p><p>{order.customerPhone}</p><p className="mt-3">{order.shippingAddress.line1}</p>{order.shippingAddress.landmark && <p>Near {order.shippingAddress.landmark}</p>}<p>{order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}</p><p>{order.shippingAddress.country}</p></div></section></div>
    </div>
  );
}
