import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { OrdersTable } from "@/components/account/orders-table";
import { Button } from "@/components/ui/button";
import { getCustomerOrders } from "@/server/customer/account-service";
import { requireCustomerPage } from "@/server/customer/auth";

export const metadata: Metadata = { title: "My account", robots: { index: false, follow: false } };

export default async function AccountPage() {
  const customer = await requireCustomerPage("/account");
  const { orders } = await getCustomerOrders(customer.authUserId, { limit: 3 });
  return (
    <div>
      <div className="account-welcome">
        <h1>Hi, {customer.name.split(" ")[0]}!</h1>
        <Link href="/products">Shop flavours <ArrowRight size={16} /></Link>
      </div>
      {orders.length > 0 && (
        <div className="account-heading">
          <h2>Recent orders</h2>
          <Link href="/account/orders">View all orders <ArrowRight size={16} /></Link>
        </div>
      )}
      {orders.length === 0 ? (
        <div className="mt-8 rounded-[2rem] border border-dashed border-primary/20 bg-white p-10 text-center">
          <h2 className="text-2xl font-black text-primary">No orders yet.</h2>
          <p className="mt-2 text-sm text-muted-foreground">Your first order will appear here.</p>
          <Button className="mt-6" asChild><Link href="/products">Start shopping</Link></Button>
        </div>
      ) : (
        <OrdersTable orders={orders} label="Recent orders" />
      )}
    </div>
  );
}
