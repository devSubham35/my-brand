import type { Metadata } from "next";
import Link from "next/link";

import { OrderSummaryCard } from "@/components/account/order-summary-card";
import { Button } from "@/components/ui/button";
import { getCustomerOrders } from "@/server/customer/account-service";
import { requireCustomerPage } from "@/server/customer/auth";

export const metadata: Metadata = { title: "My account", robots: { index: false, follow: false } };

export default async function AccountPage() {
  const customer = await requireCustomerPage("/account");
  const orders = await getCustomerOrders(customer.authUserId, 3);
  return <div><div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-black uppercase tracking-[0.18em] text-primary/45">Overview</p><h1 className="mt-2 text-4xl font-black tracking-[-0.045em] text-primary">Your recent orders</h1><p className="mt-2 text-sm text-muted-foreground">A quick look at your latest BROS deliveries.</p></div>{orders.length > 0 && <Button variant="outline" asChild><Link href="/account/orders">View all orders</Link></Button>}</div>{orders.length === 0 ? <div className="mt-8 rounded-[2rem] border border-dashed border-primary/20 bg-white p-10 text-center"><h2 className="text-2xl font-black text-primary">No orders yet.</h2><p className="mt-2 text-sm text-muted-foreground">Your first authenticated order will appear here.</p><Button className="mt-6" asChild><Link href="/products">Start shopping</Link></Button></div> : <div className="mt-7 grid gap-4">{orders.map((order) => <OrderSummaryCard key={order.reference} order={order} />)}</div>}</div>;
}
