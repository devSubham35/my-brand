import type { Metadata } from "next";
import Link from "next/link";

import { OrderSummaryCard } from "@/components/account/order-summary-card";
import { Button } from "@/components/ui/button";
import { getCustomerOrders } from "@/server/customer/account-service";
import { requireCustomerPage } from "@/server/customer/auth";

export const metadata: Metadata = { title: "My orders", robots: { index: false, follow: false } };

export default async function CustomerOrdersPage() {
  const customer = await requireCustomerPage("/account/orders");
  const orders = await getCustomerOrders(customer.authUserId);
  return <div><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-[0.18em] text-primary/45">Order history</p><h1 className="mt-2 text-4xl font-black tracking-[-0.045em] text-primary">All orders</h1><p className="mt-2 text-sm text-muted-foreground">Track payments, fulfilment and delivery details in one place.</p></div>{orders.length > 0 && <span className="rounded-full bg-secondary px-4 py-2 text-xs font-black uppercase tracking-[0.1em] text-primary">{orders.length} {orders.length === 1 ? "order" : "orders"}</span>}</div>{orders.length === 0 ? <div className="mt-8 rounded-[2rem] border border-dashed border-primary/20 bg-white p-10 text-center"><p className="font-bold text-primary">You have no authenticated orders yet.</p><Button className="mt-6" asChild><Link href="/products">Browse products</Link></Button></div> : <div className="mt-7 grid gap-4">{orders.map((order) => <OrderSummaryCard key={order.reference} order={order} />)}</div>}</div>;
}
