import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { OrderStatus } from "@/components/account/order-status";
import { formatPrice } from "@/lib/format";
import type { CustomerOrderSummary } from "@/server/customer/account-service";

type OrdersTableProps = {
  orders: CustomerOrderSummary[];
  label: string;
  offset?: number;
  historyQuery?: string;
};

export function OrdersTable({ orders, label, offset = 0, historyQuery = "" }: OrdersTableProps) {
  return (
    <div className="account-orders">
      <table aria-label={label} className="w-full text-left text-sm tabular-nums">
        <thead className="text-xs text-muted-foreground">
          <tr>
            <th scope="col" className="w-1"><abbr title="Serial number">No.</abbr></th>
            <th scope="col">Order ID</th>
            <th scope="col">Order date</th>
            <th scope="col" className="text-right">Amount</th>
            <th scope="col">Order status</th>
            <th scope="col">Action</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-primary/10">
          {orders.map((order, index) => (
            <tr key={order.reference}>
              <td className="order-number">{offset + index + 1}</td>
              <th scope="row" className="order-reference">{order.reference}</th>
              <td><time dateTime={order.createdAt.toISOString()}>{order.createdAt.toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" })}</time></td>
              <td className="order-amount text-right font-bold">{formatPrice(order.totalPaise)}</td>
              <td className="order-state"><OrderStatus value={order.status} /></td>
              <td>
                <Link href={`/account/orders/${encodeURIComponent(order.reference)}${historyQuery}`} aria-label={`Details for order ${order.reference}`} className="order-open">
                  <span>Details</span><ChevronRight size={17} aria-hidden="true" />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
