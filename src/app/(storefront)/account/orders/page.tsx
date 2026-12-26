import type { Metadata } from "next";
import { ArrowRight, History, Truck, PackageCheck } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import { redirect } from "next/navigation";
import { orderHistory, ordersPerPage, type HistoryQuery } from "@/lib/order-history";
import { OrdersTable } from "@/components/account/orders-table";
import { OrderDetails } from "@/components/account/order-details";
import { getCustomerOrders } from "@/server/customer/account-service";
import { requireCustomerPage } from "@/server/customer/auth";

export const metadata: Metadata = { title: "My orders", robots: { index: false, follow: false } };

export default async function CustomerOrdersPage({ searchParams }: { searchParams: Promise<HistoryQuery & { order?: string }> }) {
  const query = await searchParams;
  const { page, past, search } = orderHistory(query);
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
    <div className="account-history">
      <OrderDetails reference={query.order} returnTo={url + search()} authUserId={customer.authUserId} />
      <header className="crew-banner delivery-banner">
        <p><PackageCheck /> Snack tracker</p>
        <h1>My orders</h1>
        <div className="delivery-art" aria-hidden="true"><Truck /></div>
      </header>
      <nav className="order-tabs" aria-label="Filter orders">
        <Link href={url} aria-current={!past ? "page" : undefined}>All orders</Link>
        <Link href={url + search(1, true)} aria-current={past ? "page" : undefined}>Past orders</Link>
        <span className="ml-auto self-center text-xs font-bold">{total} {total === 1 ? "order" : "orders"}</span>
      </nav>
      {past && total > 0 && <p className="mb-5 text-sm text-muted-foreground">Delivered, cancelled and expired orders</p>}
      {past && !total ? (
        <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-primary/10 bg-[#fff8ed] p-5 sm:p-6">
          <span className="grid size-14 place-items-center rounded-full bg-[#ffdfad]">
            <History aria-hidden="true" className="size-7" />
          </span>
          <div className="flex-[1_1_18rem]">
            <h2 className="text-lg font-extrabold tracking-tight">No past orders yet</h2>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">Delivered, cancelled and expired orders will appear here.</p>
          </div>
          <Link href={url} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-primary px-4 text-sm font-bold text-white hover:bg-[#533022]">
            View all orders <ArrowRight aria-hidden="true" size={16} />
          </Link>
        </section>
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
          returnTo={url + search()}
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
