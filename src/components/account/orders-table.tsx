import { ChevronRight } from "lucide-react";
import Link from "next/link";

import { OrderStatus } from "@/components/account/order-status";
import { CopyableText } from "@/components/common/copyable-text";
import { formatPrice } from "@/lib/format";
import type { CustomerOrderSummary } from "@/server/customer/account-service";

type OrdersTableProps = {
  orders: CustomerOrderSummary[];
  label: string;
  offset?: number;
  returnTo: string;
};

export function OrdersTable({ orders, label, offset = 0, returnTo }: OrdersTableProps) {
  return (
    <div className="account-orders">
      <table aria-label={label} className="w-full text-left text-sm tabular-nums">
        <thead>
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
              <th scope="row" className="order-reference">
                <CopyableText inline value={order.reference} label={`Copy order ID ${order.reference}`} />
              </th>
              <td><time dateTime={order.createdAt.toISOString()}>{order.createdAt.toLocaleDateString("en-IN", { dateStyle: "medium", timeZone: "Asia/Kolkata" })}</time></td>
              <td className="order-amount text-right font-bold">{formatPrice(order.totalPaise)}</td>
              <td className="order-state"><OrderStatus value={order.status} /></td>
              <td>
                <Link
                  id={`details-${order.reference}`}
                  href={`${returnTo}${returnTo.includes("?") ? "&" : "?"}order=${encodeURIComponent(order.reference)}`}
                  scroll={false}
                  prefetch={false}
                  aria-haspopup="dialog"
                  aria-label={`Track order ${order.reference}`}
                  className="order-open"
                >
                  <span className="whitespace-nowrap">Track order</span><ChevronRight size={17} aria-hidden="true" />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
