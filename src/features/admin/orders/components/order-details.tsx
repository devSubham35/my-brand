import { Boxes, CircleX, Clock3, CreditCard, History, RefreshCw, ShoppingBag, StickyNote, type LucideIcon } from "lucide-react";
import { CopyableText } from "@/components/common/copyable-text";
import { FulfilmentForm } from "./fulfilment-form";
import { OrderDrawer } from "./order-drawer";
import { z } from "zod";

import { updateOrderStatusAction } from "@/app/admin/actions";
import { orderStages } from "@/components/account/order-progress";
import { OrderTracking } from "@/components/account/order-tracking";
import { OrderStatus } from "@/components/account/order-status";
import { formatPrice } from "@/lib/format";
import { getOrderDetails, validTransitions } from "@/server/admin/service";

const fulfilmentOptions = [...orderStages, { status: "cancelled", label: "Cancelled", icon: CircleX }];

function text(value: unknown): string {
  return typeof value === "string" ? value : "—";
}
function money(value: unknown): string {
  return formatPrice(typeof value === "number" ? value : 0);
}
function date(value: unknown): string {
  return value instanceof Date || typeof value === "string"
    ? new Date(value).toLocaleString("en-IN", {
        timeZone: "Asia/Kolkata",
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
        timeZoneName: "short",
      })
    : "—";
}

function HistoryEvent({ icon: Icon, title, status, timestamp, children }: {
  icon: LucideIcon;
  title: string;
  status: string;
  timestamp: unknown;
  children?: React.ReactNode;
}) {
  return (
    <li className="group relative flex gap-3 pb-5 last:pb-0">
      <span aria-hidden className="absolute top-8 bottom-0 left-4 w-px bg-primary/15 group-last:hidden" />
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground group-first:bg-orange-100 group-first:text-orange-800">
        <Icon size={16} aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="flex items-center gap-2 font-bold">{title}</h3>
          <OrderStatus value={status} />
        </div>
        <p className="mt-1 text-xs leading-5 text-muted-foreground tabular-nums">{date(timestamp)}</p>
        {children}
      </div>
    </li>
  );
}

function OrderHistory({ order, history, reservations }: NonNullable<Awaited<ReturnType<typeof getOrderDetails>>>) {
  // History is stored oldest first. The first transition identifies the automatic event.
  const initial = history[0]?.previous_status ?? order.status;
  const confirmedAt = reservations.find((row) => row.consumed_at)?.consumed_at ?? order.paid_at;

  return (
    <section>
      <div className="flex items-center justify-between gap-2 border-b border-primary/10 pb-4">
        <h2 className="flex items-center gap-2 font-bold">
          <History size={18} className="text-orange-700" aria-hidden />
          Order history
        </h2>
        <span className="text-xs font-medium text-muted-foreground">Newest first</span>
      </div>
      <ol className="mt-4 text-sm">
        {[...history].reverse().map((entry) => {
          const note = typeof entry.reason === "string" ? entry.reason.trim() : "";
          return (
            <HistoryEvent
              key={text(entry.id)}
              icon={RefreshCw}
              title="Status updated"
              status={text(entry.new_status)}
              timestamp={entry.created_at}
            >
              <p className="mt-2 text-xs leading-5 wrap-anywhere">
                Changed from <b className="capitalize">{text(entry.previous_status).replaceAll("_", " ")}</b> by{" "}
                <b>{text(entry.admin_name || entry.admin_email)}</b>
                {entry.admin_name ? <span className="block text-muted-foreground">{text(entry.admin_email)}</span> : null}
              </p>
              {note ? (
                <div className="mt-2 flex gap-2 rounded-lg bg-muted/50 p-3">
                  <StickyNote aria-hidden className="mt-0.5 size-4 shrink-0 text-orange-700" />
                  <p className="whitespace-pre-wrap wrap-anywhere"><b className="block text-xs">Admin note</b>{note}</p>
                </div>
              ) : <p className="mt-1 text-xs text-muted-foreground">No note added</p>}
            </HistoryEvent>
          );
        })}
        {(initial === "confirmed" || initial === "expired") && (
          <HistoryEvent
            icon={initial === "confirmed" ? CreditCard : Clock3}
            title={initial === "confirmed" ? "Payment received" : "Payment window closed"}
            status={initial}
            timestamp={initial === "confirmed" ? confirmedAt : order.updated_at}
          >
            <p className="text-xs leading-5 text-muted-foreground">Automatic update</p>
          </HistoryEvent>
        )}
        <HistoryEvent icon={ShoppingBag} title="Order placed" status="pending_payment" timestamp={order.created_at} />
      </ol>
    </section>
  );
}

export async function OrderDetails({ id, query }: { id: string; query: Record<string, string | undefined> }) {
  const parsed = z.uuid().safeParse(id);
  const details = parsed.success ? await getOrderDetails(parsed.data) : null;
  if (!details)
    return (
      <OrderDrawer>
        <p role="alert">Order not found.</p>
      </OrderDrawer>
    );
  const list = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (typeof value === "string" && !["order", "saved", "error"].includes(key)) list.set(key, value);
  }
  const order = details.order;
  const address =
    typeof order.shipping_address === "object" && order.shipping_address !== null
      ? (order.shipping_address as Record<string, unknown>)
      : {};
  const current = text(order.status);
  const next = (validTransitions[current] ?? []).filter(
    (status) => order.payment_status === "paid" || status === "cancelled",
  );
  return (
    <OrderDrawer reference={text(order.reference)} email={text(order.customer_email)}>
      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-black text-primary">Purchased items</h2>
          <OrderStatus value={current} />
        </div>
        <div className="mt-4 divide-y divide-primary/8">
          {details.items.map((item) => (
            <div key={text(item.id)} className="grid grid-cols-[1fr_auto] gap-3 py-3 text-sm">
              <div>
                <b>{text(item.product_name)}</b>
                <small className="block text-muted-foreground">
                  {Number(item.quantity)} × {money(item.unit_price_paise)}
                </small>
              </div>
              <b>{money(item.line_total_paise)}</b>
            </div>
          ))}
        </div>
        <dl className="ml-auto mt-4 space-y-2 border-t border-primary/10 pt-4 text-sm">
          <div className="flex justify-between">
            <dt>Subtotal</dt>
            <dd>{money(order.subtotal_paise)}</dd>
          </div>
          <div className="flex justify-between">
            <dt>Shipping</dt>
            <dd>{money(order.shipping_paise)}</dd>
          </div>
          <div className="flex justify-between text-lg font-black">
            <dt>Total</dt>
            <dd>{money(order.total_paise)}</dd>
          </div>
        </dl>
      </section>
      {next.length > 0 ? (
        <FulfilmentForm
          key={JSON.stringify([id, current, order.payment_status])}
          action={updateOrderStatusAction.bind(null, id, list.toString(), current)}
          reference={text(order.reference)}
          customer={{
            name: text(order.customer_name),
            email: text(order.customer_email),
            phone: text(order.customer_phone),
          }}
          current={current}
          paymentStatus={text(order.payment_status)}
          options={fulfilmentOptions.map(({ status, label, icon: Icon }) => ({
            value: status,
            label: status === current ? label + " (current)" : label,
            icon: <Icon aria-hidden className={status === "cancelled" ? "size-4 text-rose-700" : "size-4 text-current"} />,
            disabled: !next.includes(status),
          }))}
        />
      ) : (
        <OrderTracking status={current} paymentStatus={text(order.payment_status)} showPlaybackControl={false} />
      )}
      <section className="rounded-2xl bg-primary p-5 text-white">
        <h2 className="font-black">Customer and delivery</h2>
        <p className="mt-4 font-bold">{text(order.customer_name)}</p>
        <p className="text-sm text-white/65">
          {text(order.customer_email)}
          <br />
          {text(order.customer_phone)}
        </p>
        <p className="mt-4 text-sm leading-6 text-white/75">
          {text(address.line1)}
          <br />
          {address.landmark ? (
            <>
              {text(address.landmark)}
              <br />
            </>
          ) : null}
          {text(address.city)}, {text(address.state)} {text(address.postalCode)}
        </p>
      </section>

      <section className="rounded-2xl border border-primary/10 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-bold">
            <CreditCard size={18} className="text-orange-700" aria-hidden />
            Payment details
          </h2>
          <OrderStatus value={text(order.payment_status)} />
        </div>
        <dl className="mt-3 divide-y divide-primary/10 text-sm">
          {[
            { label: "Razorpay order ID", value: order.razorpay_order_id },
            { label: "Razorpay payment ID", value: order.razorpay_payment_id },
          ].map(({ label, value }) => (
            <div key={label} className="flex flex-wrap items-center justify-between gap-x-3 py-2">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="min-w-0 font-mono text-[13px] font-medium [&_[role=status]]:right-0 [&_[role=status]]:bottom-full [&_[role=status]]:left-auto">
                {typeof value === "string" && value ? (
                  <CopyableText label={"Copy " + label} value={value} />
                ) : (
                  "?"
                )}
              </dd>
            </div>
          ))}
          <div className="flex flex-wrap justify-between gap-x-3 py-3">
            <dt className="text-muted-foreground">Verified at</dt>
            <dd className="font-medium tabular-nums">{date(order.signature_verified_at)}</dd>
          </div>
          <div className="flex justify-between py-3">
            <dt className="text-muted-foreground">Refunded</dt>
            <dd className="font-bold">{money(order.refunded_amount_paise)}</dd>
          </div>
          <div className="flex justify-between pt-3">
            <dt className="text-muted-foreground">Paid amount</dt>
            <dd className="font-bold tabular-nums">
              {money(order.payment_status === "paid" || order.payment_status === "refunded" ? order.amount_paise : 0)}
            </dd>
          </div>
        </dl>
      </section>
      <section className="space-y-5 rounded-2xl border border-primary/10 bg-white p-5 shadow-sm">
        <OrderHistory {...details} />
        <div className="space-y-3 border-t border-primary/10 pt-5">
          <h2 className="flex items-center gap-2 font-bold">
            <Boxes size={18} className="text-orange-700" aria-hidden />
            Stock reservations
          </h2>
          {!details.reservations.length && (
            <p className="text-sm text-muted-foreground">No stock reservations.</p>
          )}
          {details.reservations.map((reservation) => {
            const item = details.items.find(
              (item) => item.product_id && item.product_id === reservation.product_id,
            );
            return (
              <div
                key={text(reservation.id)}
                className="rounded-xl border border-primary/10 bg-background/60 p-4 text-sm"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-bold">{item ? text(item.product_name) : "Stock hold"}</h3>
                  <span className="rounded-md border border-primary/10 bg-white px-2 py-1 text-xs font-semibold">
                    Qty {Number(reservation.quantity)}
                  </span>
                </div>
                <dl className="mt-3 space-y-2 text-[13px]">
                  {[
                    ["Expiry", reservation.expires_at],
                    ["Released", reservation.released_at],
                    ["Consumed", reservation.consumed_at],
                  ].map(([label, value]) => (
                    <div key={text(label)} className="flex flex-wrap justify-between gap-x-3">
                      <dt className="text-muted-foreground">{text(label)}</dt>
                      <dd className="font-medium tabular-nums">{date(value)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            );
          })}
        </div>
      </section>
    </OrderDrawer>
  );
}
