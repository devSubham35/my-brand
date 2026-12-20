import Link from "next/link";

import { AdminCombobox } from "@/components/admin/admin-combobox";
import { ValidatedForm } from "@/components/admin/validated-form";
import { OrdersDataTable } from "@/features/admin/orders/components/orders-table";
import { Notice, PageHeader } from "@/components/common/page-header";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton } from "@/components/ui/submit-button";
import { requireAdminPage } from "@/server/admin/auth";
import { listOrders } from "@/server/admin/service";

export const dynamic = "force-dynamic";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ q?: string; status?: string; payment?: string; sort?: "oldest" | "newest"; page?: string; error?: string; saved?: string }> }) {
  await requireAdminPage();
  const query = await searchParams; const result = await listOrders({ search: query.q, status: query.status ?? "all", payment: query.payment ?? "all", sort: query.sort, page: Number(query.page) || 1 });
  const base = new URLSearchParams(); if (query.q) base.set("q",query.q); if (query.status) base.set("status",query.status); if (query.payment) base.set("payment",query.payment); if (query.sort) base.set("sort",query.sort);
  return <><PageHeader eyebrow="Fulfilment" title="Orders" description="Payment authority remains Razorpay; order actions only manage valid fulfilment transitions." /><Notice error={query.error} saved={query.saved} />
    <ValidatedForm validation="orderFilter" className="mb-5 grid items-end gap-3 rounded-2xl bg-white p-4 shadow-sm md:grid-cols-2 xl:grid-cols-[1.2fr_1fr_1fr_0.8fr_auto]"><div className="space-y-2"><Label htmlFor="order-search">Search orders</Label><Input id="order-search" className="h-11 rounded-xl bg-white" name="q" placeholder="Reference, customer or phone" defaultValue={query.q} /></div><AdminCombobox name="status" label="Order status" defaultValue={query.status ?? "all"} options={[{value:"all",label:"All order states"},{value:"pending_payment",label:"Pending payment"},{value:"confirmed",label:"Confirmed"},{value:"processing",label:"Processing"},{value:"packed",label:"Packed"},{value:"shipped",label:"Shipped"},{value:"delivered",label:"Delivered"},{value:"cancelled",label:"Cancelled"},{value:"expired",label:"Expired"}]} /><AdminCombobox name="payment" label="Payment status" defaultValue={query.payment ?? "all"} options={[{value:"all",label:"All payments"},{value:"pending",label:"Pending"},{value:"paid",label:"Paid"},{value:"failed",label:"Failed"},{value:"refunded",label:"Refunded"}]} /><AdminCombobox name="sort" label="Sort order" defaultValue={query.sort ?? "newest"} options={[{value:"newest",label:"Newest first"},{value:"oldest",label:"Oldest first"}]} /><SubmitButton className="h-11 md:col-span-2 xl:col-span-1" size="sm" pendingLabel="Filtering…">Filter</SubmitButton></ValidatedForm>
    <OrdersDataTable data={result.rows.map((order) => ({ id: order.id, reference: order.reference, customerName: order.customer_name, customerPhone: order.customer_phone, status: order.status, paymentStatus: order.payment_status, totalPaise: order.total_paise, createdAt: order.created_at.toISOString() }))} />
    <div className="mt-4 flex justify-end gap-2">{result.page>1&&<Button asChild size="sm" variant="outline"><Link href={`?${new URLSearchParams([...base,["page",String(result.page-1)]]).toString()}`}>Previous</Link></Button>}<span className="px-3 py-2 text-sm">Page {result.page} of {result.pages}</span>{result.page<result.pages&&<Button asChild size="sm" variant="outline"><Link href={`?${new URLSearchParams([...base,["page",String(result.page+1)]]).toString()}`}>Next</Link></Button>}</div>
  </>;
}
