import { AdminLinkProgress } from "@/components/admin/list-controls";
import Link from "next/link";

import { PageHeader, StatusBadge as StatusChip } from "@/components/common/page-header";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { requireAdminPage } from "@/server/admin/auth";
import { getDashboard } from "@/server/admin/service";

export const dynamic = "force-dynamic";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireAdminPage();
  const value = (await searchParams).range;
  const range = value === "7" || value === "30" || value === "90" ? Number(value) as 7 | 30 | 90 : null;
  const ranges = [
    { label: "All", value: null },
    { label: "7 days", value: 7 },
    { label: "30 days", value: 30 },
    { label: "90 days", value: 90 },
  ] as const;
  const data = await getDashboard(range);
  const summary = data.summary;
  const cards = [
    ["Total revenue", formatPrice(summary?.total_revenue ?? 0)], ["Today’s revenue", formatPrice(summary?.today_revenue ?? 0)],
    ["Total orders", summary?.total_orders ?? 0], ["Today’s orders", summary?.today_orders ?? 0],
    ["Pending payments", summary?.pending_payments ?? 0], ["Successful payments", summary?.successful_payments ?? 0],
    ["Total products", summary?.total_products ?? 0], ["Low stock", summary?.low_stock_products ?? 0],
  ];
  const maximum = Math.max(1, ...data.revenue.map((item) => item.revenue_paise));
  return <>
    <PageHeader title="Dashboard" action={<nav aria-label="Dashboard date range" role="tablist" className="grid w-full grid-cols-4 rounded-xl border border-primary/10 bg-primary/5 p-1 shadow-inner sm:w-auto">{ranges.map((option) => { const active = option.value === range; return <Link key={option.label} href={option.value === null ? "/admin/dashboard" : `/admin/dashboard?range=${option.value}`} role="tab" aria-selected={active} aria-current={active ? "page" : undefined} className={cn("inline-flex h-10 min-w-16 items-center justify-center rounded-lg px-3 text-sm font-bold text-primary/60 transition-colors hover:bg-white/70 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1", active && "bg-primary text-white shadow-sm hover:bg-primary hover:text-white")}>{option.label}<AdminLinkProgress /></Link>; })}</nav>} />
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{cards.map(([label, metric]) => <article key={String(label)} className="rounded-2xl border border-primary/8 bg-white p-5 shadow-sm"><p className="text-xs font-black uppercase tracking-wider text-primary/45">{label}</p><p className="mt-3 text-3xl font-black tracking-tight text-primary">{metric}</p></article>)}</div>
    <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
      <section className="rounded-2xl bg-white p-5 shadow-sm"><h2 className="font-black text-primary">Daily revenue and order trend</h2><div className="mt-6 flex h-52 items-end gap-1 overflow-hidden">{data.revenue.map((item) => <div key={item.day} className="group flex min-w-2 flex-1 flex-col items-center justify-end gap-1" title={`${item.day}: ${formatPrice(item.revenue_paise)}, ${item.order_count} orders`}><span className="text-[0.55rem] font-bold text-primary/40 opacity-0 group-hover:opacity-100">{item.order_count}</span><div className="w-full rounded-t bg-accent" style={{ height: `${Math.max(3, item.revenue_paise / maximum * 100)}%` }} /></div>)}</div><div className="mt-2 flex justify-between text-[0.65rem] text-muted-foreground"><span>{data.revenue[0]?.day}</span><span>{data.revenue.at(-1)?.day}</span></div></section>
      <section className="rounded-2xl bg-primary p-5 text-white"><h2 className="font-black">Product performance</h2><div className="mt-4 space-y-3">{data.productSales.length ? data.productSales.map((item) => <div key={item.name} className="flex justify-between gap-4 border-b border-white/10 pb-3 text-sm"><span><b>{item.name}</b><small className="block text-white/50">{item.units} units</small></span><b className="text-accent">{formatPrice(item.revenue_paise)}</b></div>) : <p className="text-sm text-white/55">Sales will appear after verified payments.</p>}</div></section>
    </div>
    <section className="mt-6 rounded-2xl bg-white p-5 shadow-sm"><h2 className="font-black text-primary">Recent activity</h2><div className="mt-4 divide-y divide-primary/8">{data.activity.length ? data.activity.map((item, index) => <div key={`${item.kind}-${item.title}-${index}`} className="flex items-center justify-between gap-3 py-3 text-sm"><div><b className="text-primary">{item.title}</b><span className="ml-2 text-xs text-muted-foreground">{item.kind}</span></div><div className="flex items-center gap-3"><StatusChip value={item.detail} /><time className="hidden text-xs text-muted-foreground sm:block">{new Date(item.happened_at).toLocaleString("en-IN")}</time></div></div>) : <p className="py-8 text-center text-sm text-muted-foreground">No order activity yet.</p>}</div></section>
  </>;
}
