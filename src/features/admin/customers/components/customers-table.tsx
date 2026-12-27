"use client";

import { ArrowUpRight, Eye } from "lucide-react";
import Link from "next/link";

import { OrderStatus } from "@/components/account/order-status";
import { CopyableText } from "@/components/common/copyable-text";
import { Button } from "@/components/ui/button";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { formatPrice } from "@/lib/format";
import type { CustomerRow } from "@/server/admin/customers";

type Customer = Omit<CustomerRow, "methods"> & { signIn: string };

const date = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" });
const time = new Intl.DateTimeFormat("en-IN", { timeStyle: "short", timeZone: "Asia/Kolkata" });
const timestamp = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

function EmailStatusBadge({ verified }: { verified: boolean }) {
  return verified ? (
    <span className="inline-flex min-w-16 justify-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-800">
      Verified
    </span>
  ) : <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-bold text-amber-900">Unverified</span>;
}

const columns: DataTableColumn<Customer>[] = [
  {
    id: "customerId", header: "Customer ID", headerClassName: "normal-case", className: "whitespace-nowrap text-xs tabular-nums [&_button]:size-6",
    cell: customer => (
      <CopyableText
        value={customer.id}
        displayValue={customer.id.length > 13 ? `${customer.id.slice(0, 8)}…${customer.id.slice(-4)}` : undefined}
        label={`Copy customer ID for ${customer.name}`}
      />
    ),
  },
  {
    id: "customer", header: "Customer", sortValue: customer => customer.name,
    className: "min-w-60 max-w-sm wrap-anywhere",
    cell: customer => (
      <>
        <b>{customer.name}</b>
        <small className="flex text-muted-foreground [&_button]:size-6">
          <CopyableText value={customer.email} label={`Copy email for ${customer.name}`} />
        </small>
      </>
    ),
  },
  {
    id: "joined", header: "Joined", sortValue: customer => customer.joined.getTime(), className: "whitespace-nowrap",
    cell: customer => (
      <time dateTime={customer.joined.toISOString()}>
        {date.format(customer.joined)}
        <small className="block text-muted-foreground">{time.format(customer.joined)} IST</small>
      </time>
    ),
  },
  { id: "methods", header: "Sign-in method", sortValue: customer => customer.signIn, cell: customer => customer.signIn },
  {
    id: "verified", header: "Email status", sortValue: customer => customer.verified,
    cell: customer => <EmailStatusBadge verified={customer.verified} />,
  },
  { id: "paid_orders", header: "Paid orders", sortValue: customer => customer.paid_orders, cell: customer => customer.paid_orders },
  { id: "spent", header: "Net spend", sortValue: customer => Number(customer.spent), className: "font-bold", cell: customer => formatPrice(Number(customer.spent)) },
  {
    id: "actions", header: "Action", headerClassName: "text-center normal-case", className: "text-center",
    cell: customer => <CustomerDrawer customer={customer} />,
  },
];

function CustomerDrawer({ customer }: { customer: Customer }) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button
          type="button" size="sm" variant="outline"
          className="h-8 w-18 gap-1.5 border bg-white px-2.5 text-xs font-medium transition-colors duration-150 hover:border-orange-300 hover:bg-orange-50 hover:text-orange-800 active:translate-y-0 motion-reduce:transition-none"
          aria-label={`View details for ${customer.name}`}
        >
          <Eye className="size-3.5" aria-hidden />
          View
        </Button>
      </DialogTrigger>
      <DialogContent
        className="top-0 right-0 left-auto flex h-dvh max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none border-y-0 border-r-0 bg-white p-0 shadow-2xl data-[state=open]:slide-in-from-right-full data-[state=closed]:slide-out-to-right-full motion-reduce:animate-none sm:max-w-lg"
        closeButtonClassName="top-3 right-3 grid size-10 place-items-center rounded-lg hover:bg-muted"
      >
        <header className="shrink-0 border-b bg-background px-5 py-4">
          <DialogTitle className="pr-12 text-lg font-bold">Customer details</DialogTitle>
          <div className="mt-1 flex items-center gap-2 text-xs tabular-nums [&_[role=status]]:top-full [&_[role=status]]:right-0 [&_[role=status]]:left-auto">
            <span className="shrink-0 font-medium text-muted-foreground">Customer ID:</span>
            <CopyableText value={customer.id} label="Copy customer ID" />
          </div>
          <DialogDescription className="sr-only">Account and order history for {customer.name}</DialogDescription>
        </header>
        <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-5 text-sm sm:p-6">
          <div>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <h3 className="text-xl font-bold wrap-anywhere">{customer.name}</h3>
              <EmailStatusBadge verified={customer.verified} />
            </div>
            <div className="mt-1 pr-16 text-muted-foreground">
              <CopyableText value={customer.email} label="Copy email" />
            </div>
          </div>
          <dl className="grid grid-cols-2 divide-x rounded-lg border bg-background py-4">
            <div className="px-4">
              <dt className="text-xs text-muted-foreground">Paid orders</dt>
              <dd className="mt-1 text-lg font-bold">{customer.paid_orders}</dd>
            </div>
            <div className="px-4">
              <dt className="text-xs text-muted-foreground">Net spend</dt>
              <dd className="mt-1 text-lg font-bold wrap-anywhere">{formatPrice(Number(customer.spent))}</dd>
            </div>
          </dl>
          <dl className="space-y-3">
            {[
              ["Joined (IST)", timestamp.format(customer.joined)],
              ["Sign-in method", customer.signIn],
              ["Latest checkout phone", customer.phone || "Unavailable"],
              ["Last shipping location", customer.location || "Unavailable"],
            ].map(([label, value]) => (
              <div key={label} className="flex flex-wrap justify-between gap-x-4 gap-y-1">
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-semibold wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
          <section className="border-t pt-5">
            <h3 className="mb-3 text-base font-bold">Recent orders</h3>
            {customer.recent?.length ? customer.recent.map(order => (
              <Link key={order.id} href={{ pathname: "/admin/orders", query: { order: order.id } }} prefetch={false} className="flex items-center justify-between gap-3 border-b py-3 hover:text-orange-800">
                <span className="min-w-0 wrap-anywhere">
                  <strong>{order.reference}</strong>
                  <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                    <time dateTime={order.placed}>{date.format(new Date(order.placed))}</time>
                    <OrderStatus value={order.status} />
                  </span>
                </span>
                <span className="flex items-center gap-2 font-semibold">{formatPrice(order.total)}<ArrowUpRight className="size-4" /></span>
              </Link>
            )) : <p className="text-muted-foreground">No orders yet.</p>}
          </section>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function CustomersDataTable({ data }: { data: Customer[] }) {
  return (
    <DataTable caption="Storefront customers" columns={columns} data={data} emptyMessage="No customers found."
      getRowId={customer => customer.id} minWidth={1260} />
  );
}
