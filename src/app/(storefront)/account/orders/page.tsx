import type { Metadata } from "next";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { redirect } from "next/navigation";
import { orderHistory, ordersPerPage, type HistoryQuery } from "@/lib/order-history";
import { OrdersTable } from "@/components/account/orders-table";
import { getCustomerOrders } from "@/server/customer/account-service";
import { requireCustomerPage } from "@/server/customer/auth";

export const metadata: Metadata = { title: "My orders", robots: { index: false, follow: false } };

export default async function CustomerOrdersPage({ searchParams }: { searchParams: Promise<HistoryQuery> }) {
  const { page, past, search } = orderHistory(await searchParams);
  const url = "/account/orders";
  const customer = await requireCustomerPage(url + search());
  const offset = (page - 1) * ordersPerPage;
  const { orders, total } = await getCustomerOrders(customer.authUserId, {
    limit: ordersPerPage,
    offset,
    past,
  });
  const pages = Math.ceil(total / ordersPerPage);
  if (page > 1 && !orders.length) redirect(url + search(1));
  return (
    <div>
      <div className="account-heading">
        <h1>My orders</h1>
        {total > 0 && (
          <span>{total} {total === 1 ? "order" : "orders"}</span>
        )}
      </div>
      <nav className="order-tabs" aria-label="Filter orders">
        <Link href={url} aria-current={!past ? "page" : undefined}>All orders</Link>
        <Link href={url + search(1, true)} aria-current={past ? "page" : undefined}>Past orders</Link>
      </nav>
      {past && <p className="mb-5 text-sm text-muted-foreground">Delivered, cancelled and expired orders</p>}
      {past && !total ? (
        <p className="rounded-3xl bg-card p-8 font-bold">No past orders yet.</p>
      ) : !total ? (
        <div className="empty-bag">
          <Image src="/images/bros-pudina.webp" width={1254} height={1254} sizes="(max-width: 760px) 68vw, 300px" alt="" />
          <div>
            <h2 className="snack-title">No orders yet.</h2>
            <p className="mt-4">Your first order will appear here.</p>
            <Link className="snack-cta mt-6" href="/products">Browse flavours <ArrowRight /></Link>
          </div>
        </div>
      ) : (
        <OrdersTable
          orders={orders}
          label={past ? "Past orders" : "All orders"}
          offset={offset}
          historyQuery={search()}
        />
      )}
      {pages > 1 && (
        <nav className="history-links mt-6" aria-label="Order history pages">
          {page > 1 && <Link href={url + search(page - 1)}>Previous</Link>}
          <span>Page {page} of {pages}</span>
          {page < pages && <Link href={url + search(page + 1)}>Next</Link>}
        </nav>
      )}
    </div>
  );
}
