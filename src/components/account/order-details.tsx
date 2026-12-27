import { notFound } from "next/navigation";
import { OrderDrawer } from "@/components/account/order-drawer";
import { OrderReviewButton } from "@/components/account/review-editor";
import { OrderTracking } from "@/components/account/order-tracking";
import { formatPrice } from "@/lib/format";
import { getCustomerOrder } from "@/server/customer/account-service";

export async function OrderDetails({
  reference,
  returnTo,
  authUserId,
}: {
  reference?: string;
  returnTo: string;
  authUserId: string;
}) {
  if (typeof reference !== "string" || !reference) return null;
  const order = await getCustomerOrder(authUserId, reference);
  if (!order) notFound();

  return (
    <OrderDrawer key={order.reference} reference={order.reference} returnTo={returnTo}>
      <OrderTracking status={order.status} paymentStatus={order.paymentStatus} showPlaybackControl={false} />
      <section className="rounded-2xl border border-primary/10 bg-card p-5">
        <h2 className="text-xl font-black text-primary">Items</h2>
        <div className="mt-4 divide-y divide-primary/10">
          {order.items.map((item) => (
            <div
              key={item.id}
              className="grid grid-cols-[1fr_auto] gap-x-4 py-4 first:pt-0"
            >
              <div>
                <p className="font-black text-primary">{item.productName}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  {item.quantity} × {formatPrice(item.unitPricePaise)}
                </p>
              </div>
              <p className="font-black text-primary">{formatPrice(item.lineTotalPaise)}</p>
            </div>
          ))}
        </div>
        <div className="mt-4 space-y-3 border-t border-primary/10 pt-5 text-sm">
          <div className="flex justify-between">
            <span>Subtotal</span>
            <strong>{formatPrice(order.subtotalPaise)}</strong>
          </div>
          <div className="flex justify-between">
            <span>Shipping</span>
            <strong>{order.shippingPaise ? formatPrice(order.shippingPaise) : "Free"}</strong>
          </div>
          <div className="flex justify-between text-lg text-primary">
            <strong>Total</strong>
            <strong>{formatPrice(order.totalPaise)}</strong>
          </div>
        </div>
      </section>
      <section className="rounded-2xl border border-primary/10 bg-card p-5">
        <h2 className="text-xl font-black text-primary">Delivery</h2>
        <div className="mt-4 text-sm leading-6 text-muted-foreground">
          <p className="font-bold text-foreground">{order.customerName}</p>
          <p>{order.customerEmail}</p>
          <p>{order.customerPhone}</p>
          <p className="mt-3">{order.shippingAddress.line1}</p>
          {order.shippingAddress.landmark && <p>Near {order.shippingAddress.landmark}</p>}
          <p>
            {order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.postalCode}
          </p>
          <p>{order.shippingAddress.country}</p>
        </div>
      </section>
      {order.reviewItems.length > 0 && (
        <OrderReviewButton items={order.reviewItems} reference={order.reference}
          className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-3 text-sm font-bold text-white hover:bg-primary/90 disabled:opacity-60" />
      )}
    </OrderDrawer>
  );
}
