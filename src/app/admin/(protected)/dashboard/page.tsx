import { DashboardKpis } from "@/components/admin/dashboard-kpis";
import { DashboardTrendChart } from "@/components/admin/dashboard-trend-chart";
import { AdminLinkProgress } from "@/components/admin/list-controls";
import Link from "next/link";

import { PageHeader } from "@/components/common/page-header";
import { RecentActivity } from "@/components/admin/recent-activity";
import { ProductPerformance } from "@/components/admin/product-performance";
import { cn } from "@/lib/utils";
import { requireAdminPage } from "@/server/admin/auth";
import { getDashboard } from "@/server/admin/service";

export const dynamic = "force-dynamic";

export default async function DashboardPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  await requireAdminPage();
  const value = (await searchParams).range;
  const ranges = [
    { label: "All", value: null },
    { label: "1 day", value: 1 },
    { label: "7 days", value: 7 },
    { label: "30 days", value: 30 },
    { label: "90 days", value: 90 },
  ] as const;
  const range = ranges.find(option => String(option.value) === value)?.value ?? null;
  const data = await getDashboard(range);
  return <>
    <PageHeader title="Dashboard" action={<nav aria-label="Dashboard date range" role="tablist" className="grid w-full grid-cols-5 rounded-xl border border-primary/10 bg-primary/5 p-1 shadow-inner sm:w-auto">{ranges.map((option) => { const active = option.value === range; return <Link key={option.label} href={option.value === null ? "/admin/dashboard" : `/admin/dashboard?range=${option.value}`} role="tab" aria-selected={active} aria-current={active ? "page" : undefined} className={cn("inline-flex h-10 whitespace-nowrap items-center justify-center rounded-lg px-1.5 text-xs sm:px-3 sm:text-sm font-bold text-primary/60 transition-colors hover:bg-white/70 hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1", active && "bg-primary text-white shadow-sm hover:bg-primary hover:text-white")}>{option.label}<AdminLinkProgress /></Link>; })}</nav>} />
    <DashboardKpis summary={data.summary} />
    <div className="mt-6 grid gap-6 xl:grid-cols-[1.5fr_1fr]">
      <DashboardTrendChart data={data.revenue} />
      <ProductPerformance rows={data.productSales} />
    </div>
    <RecentActivity items={data.activity} />
  </>;
}
