import { ArrowDownRight, ArrowUpRight, Minus, Banknote, Boxes, CreditCard, ShoppingBag } from "lucide-react";

import { formatPrice } from "@/lib/format";
import type { getDashboard } from "@/server/admin/service";

type Summary = Awaited<ReturnType<typeof getDashboard>>["summary"];

const percent = new Intl.NumberFormat("en-IN", { style: "percent", maximumFractionDigits: 1, signDisplay: "exceptZero" });

function DailyChange({ current, previous }: { current: number; previous: number }) {
  const delta = current - previous;
  const Icon = delta > 0 ? ArrowUpRight : delta < 0 ? ArrowDownRight : Minus;
  const tone = delta > 0 ? "bg-emerald-50 text-emerald-800" : delta < 0 ? "bg-rose-50 text-rose-800" : "bg-muted text-muted-foreground";
  const value = previous === 0 && delta > 0 ? "New" : percent.format(previous ? delta / previous : 0);
  const description = value === "New" ? "Up from zero on the previous day" : `${value} compared with the previous day`;

  return (
    <span title={description} className={`inline-flex items-center gap-0.5 whitespace-nowrap rounded px-1.5 py-0.5 text-[11px] font-semibold ${tone}`}>
      <Icon aria-hidden className="size-3" />
      <span aria-hidden>{value}</span><span className="sr-only">{description}</span>
    </span>
  );
}

export function DashboardKpis({ summary }: { summary: Summary }) {
  const cards = [
    {
      title: "Net revenue", value: formatPrice(summary.total_revenue), icon: Banknote,
      note: `After ${formatPrice(summary.refunded_paise)} in refunds`,
      details: [
        ["Today", formatPrice(summary.today_revenue), <DailyChange key="today" current={summary.today_revenue} previous={summary.yesterday_revenue} />],
        ["Yesterday", formatPrice(summary.yesterday_revenue), <DailyChange key="yesterday" current={summary.yesterday_revenue} previous={summary.day_before_revenue} />],
      ],
      tone: "bg-orange-100 text-orange-900",
    },
    {
      title: "Total orders", value: summary.total_orders, icon: ShoppingBag,
      note: "Across all order statuses",
      details: [
        ["Today", summary.today_orders, <DailyChange key="today" current={summary.today_orders} previous={summary.yesterday_orders} />],
        ["Yesterday", summary.yesterday_orders, <DailyChange key="yesterday" current={summary.yesterday_orders} previous={summary.day_before_orders} />],
      ],
      tone: "bg-sky-50 text-sky-800",
    },
    {
      title: "Successful payments", value: summary.successful_payments, icon: CreditCard,
      note: `${formatPrice(summary.pending_paise)} awaiting payment`,
      details: [["Pending", summary.pending_payments], ["Failed", summary.failed_payments]],
      tone: "bg-emerald-50 text-emerald-800",
    },
    {
      title: "Total products", value: summary.total_products, icon: Boxes,
      note: `Low stock at ${summary.low_stock_threshold} units or fewer`,
      details: [["Active", summary.active_products], ["Low stock", summary.low_stock_products]],
      tone: "bg-violet-50 text-violet-800",
    },
  ] as const;

  return (
    <section aria-label="Store overview" className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
      {cards.map(({ title, value, icon: Icon, tone, note, details }) => (
        <article key={title} className="flex min-w-0 flex-col rounded-2xl border border-border bg-white px-5 pt-4 shadow-sm">
          <h2 className="flex items-center gap-2.5 text-sm font-semibold text-primary">
            <span className={`grid size-8 shrink-0 place-items-center rounded-lg ${tone}`}>
              <Icon aria-hidden className="size-4" />
            </span>
            {title}
          </h2>
          <p className="mt-3 text-3xl leading-tight font-bold tracking-tight text-primary tabular-nums">{value.toLocaleString("en-IN")}</p>
          <p className="mt-1 mb-4 text-xs leading-5 text-muted-foreground">{note}</p>
          <dl className="mt-auto grid grid-cols-2 divide-x divide-border border-t border-border py-3">
            {details.map(([label, metric, change]) => (
              <div key={label} className="min-w-0 pr-2 last:pr-0 last:pl-4">
                <dt className="text-xs text-muted-foreground">{label}</dt>
                <dd className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-bold text-primary tabular-nums">
                  {metric.toLocaleString("en-IN")}
                  {change}
                </dd>
              </div>
            ))}
          </dl>
        </article>
      ))}
    </section>
  );
}
