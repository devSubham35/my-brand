import { notFound } from "next/navigation";
import { z } from "zod";

import { updateOrderStatusAction } from "@/app/admin/actions";
import { AdminCombobox } from "@/components/admin/admin-combobox";
import { ValidatedForm } from "@/components/admin/validated-form";
import { Notice, PageHeader, StatusBadge as StatusChip } from "@/components/common/page-header";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatPrice } from "@/lib/format";
import { requireAdminPage } from "@/server/admin/auth";
import { getOrderDetails } from "@/server/admin/service";

export const dynamic = "force-dynamic";

function text(value: unknown): string { return typeof value === "string" ? value : "—"; }
function money(value: unknown): string { return formatPrice(typeof value === "number" ? value : 0); }
function date(value: unknown): string { return value instanceof Date || typeof value === "string" ? new Date(value).toLocaleString("en-IN") : "—"; }

export default async function OrderDetailsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ error?: string; saved?: string }> }) {
  await requireAdminPage();
  const parsed = z.uuid().safeParse((await params).id); if (!parsed.success) notFound();
  const details = await getOrderDetails(parsed.data); if (!details) notFound();
  const query = await searchParams; const order = details.order;
  const address = typeof order.shipping_address === "object" && order.shipping_address !== null ? order.shipping_address as Record<string, unknown> : {};
  const transitions: Record<string,string[]> = { confirmed:["processing","cancelled"],processing:["packed","cancelled"],packed:["shipped","cancelled"],shipped:["delivered"] };
  const current = text(order.status); const next = transitions[current] ?? [];
  return <><PageHeader eyebrow="Order details" title={text(order.reference)} description="Historical item names and prices are read-only snapshots." /><Notice error={query.error} saved={query.saved} />
    <div className="grid gap-6 xl:grid-cols-[1.3fr_0.7fr]"><div className="space-y-6">
      <section className="rounded-2xl bg-white p-5 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3"><h2 className="font-black text-primary">Purchased items</h2><div className="flex gap-2"><StatusChip value={current}/><StatusChip value={text(order.payment_status)}/></div></div><div className="mt-4 divide-y divide-primary/8">{details.items.map((item)=><div key={text(item.id)} className="grid grid-cols-[1fr_auto] gap-3 py-3 text-sm"><div><b>{text(item.product_name)}</b><small className="block text-muted-foreground">{Number(item.quantity)} × {money(item.unit_price_paise)}</small></div><b>{money(item.line_total_paise)}</b></div>)}</div><dl className="ml-auto mt-4 max-w-xs space-y-2 border-t border-primary/10 pt-4 text-sm"><div className="flex justify-between"><dt>Subtotal</dt><dd>{money(order.subtotal_paise)}</dd></div><div className="flex justify-between"><dt>Shipping</dt><dd>{money(order.shipping_paise)}</dd></div><div className="flex justify-between text-lg font-black"><dt>Total</dt><dd>{money(order.total_paise)}</dd></div></dl></section>
      <section className="rounded-2xl bg-white p-5 shadow-sm"><h2 className="font-black text-primary">Timeline and reservations</h2><div className="mt-4 space-y-3">{details.history.map((entry)=><div key={text(entry.id)} className="border-l-2 border-accent pl-4 text-sm"><b>{text(entry.previous_status)} → {text(entry.new_status)}</b><p className="text-muted-foreground">{text(entry.reason)} · {text(entry.admin_email)} · {date(entry.created_at)}</p></div>)}{!details.history.length&&<p className="text-sm text-muted-foreground">No manual fulfilment changes yet.</p>}</div><div className="mt-5 grid gap-2 sm:grid-cols-2">{details.reservations.map((reservation)=><div key={text(reservation.id)} className="rounded-xl bg-muted p-3 text-xs"><b>Quantity {Number(reservation.quantity)}</b><p>Expires: {date(reservation.expires_at)}</p><p>Released: {date(reservation.released_at)}</p><p>Consumed: {date(reservation.consumed_at)}</p></div>)}</div></section>
    </div><aside className="space-y-6">
      <section className="rounded-2xl bg-primary p-5 text-white"><h2 className="font-black">Customer and delivery</h2><p className="mt-4 font-bold">{text(order.customer_name)}</p><p className="text-sm text-white/65">{text(order.customer_email)}<br/>{text(order.customer_phone)}</p><p className="mt-4 text-sm leading-6 text-white/75">{text(address.line1)}<br/>{text(address.landmark)}<br/>{text(address.city)}, {text(address.state)} {text(address.postalCode)}</p></section>
      <section className="rounded-2xl bg-white p-5 shadow-sm"><h2 className="font-black text-primary">Payment authority</h2><dl className="mt-4 space-y-2 text-xs"><div><dt className="text-muted-foreground">Razorpay order</dt><dd className="break-all font-bold">{text(order.razorpay_order_id)}</dd></div><div><dt className="text-muted-foreground">Razorpay payment</dt><dd className="break-all font-bold">{text(order.razorpay_payment_id)}</dd></div><div><dt className="text-muted-foreground">Verified</dt><dd>{date(order.signature_verified_at)}</dd></div><div><dt className="text-muted-foreground">Refunded</dt><dd>{money(order.refunded_amount_paise)}</dd></div></dl></section>
      {next.length>0&&<ValidatedForm validation="orderStatus" action={updateOrderStatusAction.bind(null, parsed.data)} className="space-y-4 rounded-2xl border border-primary/10 bg-white p-5 shadow-sm"><h2 className="font-black text-primary">Update fulfilment</h2><AdminCombobox name="status" label="New order status" defaultValue={next[0]} required options={next.map((state)=>({value:state,label:state.replaceAll("_"," ").replace(/^./,(character)=>character.toUpperCase())}))} /><div className="space-y-2"><Label htmlFor="status-reason">Reason</Label><Input id="status-reason" name="reason" className="h-11 rounded-xl bg-white" placeholder="Optional reason" /></div><SubmitButton size="sm" pendingLabel="Updating…">Update status</SubmitButton><p className="text-xs text-muted-foreground">This cannot change payment status or historical prices.</p></ValidatedForm>}
    </aside></div>
  </>;
}
