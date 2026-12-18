import { ArrowUpRight, CalendarDays, Package } from "lucide-react";
import Link from "next/link";

import { OrderStatus } from "@/components/account/order-status";
import { formatPrice } from "@/lib/format";
import type { CustomerOrderSummary } from "@/server/customer/account-service";

export function OrderSummaryCard({ order }: { order: CustomerOrderSummary }) {
  const orderDate = order.createdAt.toLocaleDateString("en-IN", {
    dateStyle: "medium",
    timeZone: "Asia/Kolkata",
  });

  return (
    <Link
      href={`/account/orders/${encodeURIComponent(order.reference)}`}
      aria-label={`View order ${order.reference}`}
      className="group grid gap-5 rounded-[1.75rem] border border-primary/10 bg-white p-5 shadow-[0_12px_35px_rgb(24_61_43/0.05)] transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-primary/25 hover:shadow-[0_16px_40px_rgb(24_61_43/0.1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:p-6 lg:grid-cols-[minmax(17rem,1.5fr)_minmax(10rem,0.7fr)_minmax(10rem,0.7fr)_auto] lg:items-center"
    >
      <div className="flex min-w-0 items-center gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary text-primary">
          <Package className="size-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <p className="text-[0.65rem] font-black uppercase tracking-[0.16em] text-primary/45">Order reference</p>
          <p className="mt-1 truncate font-mono text-sm font-black text-primary">{order.reference}</p>
          <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <CalendarDays className="size-3.5" aria-hidden="true" />
            Placed on {orderDate}
          </p>
        </div>
      </div>

      <div>
        <p className="mb-2 text-[0.62rem] font-black uppercase tracking-[0.14em] text-primary/40">Order status</p>
        <OrderStatus value={order.status} />
      </div>
      <div>
        <p className="mb-2 text-[0.62rem] font-black uppercase tracking-[0.14em] text-primary/40">Payment</p>
        <OrderStatus value={order.paymentStatus} />
      </div>
      <div className="flex items-center justify-between gap-5 border-t border-primary/10 pt-4 lg:justify-end lg:border-l lg:border-t-0 lg:pl-6 lg:pt-0">
        <div className="lg:text-right">
          <p className="text-[0.62rem] font-black uppercase tracking-[0.14em] text-primary/40">Order total</p>
          <p className="mt-1 text-xl font-black tracking-[-0.03em] text-primary">{formatPrice(order.totalPaise)}</p>
        </div>
        <span className="grid size-10 shrink-0 place-items-center rounded-full border border-primary/10 text-primary transition-colors group-hover:bg-primary group-hover:text-white">
          <ArrowUpRight className="size-4" aria-hidden="true" />
        </span>
      </div>
    </Link>
  );
}
