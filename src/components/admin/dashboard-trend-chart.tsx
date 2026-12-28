"use client";

import { useId, useState } from "react";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { formatPrice } from "@/lib/format";

const switchGroup = "inline-flex rounded-lg bg-muted p-1";
const switchTab = "rounded-md px-3 py-1.5 text-xs font-semibold text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring aria-pressed:bg-white aria-pressed:text-primary aria-pressed:shadow-sm";

const metrics = [
  { key: "revenue_paise", label: "Revenue", color: "#b75a20" },
  { key: "order_count", label: "Orders", color: "#286c62" },
] as const;

const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });
const dayLabel = new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
const fullDate = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeZone: "UTC" });
const tick = { fill: "var(--muted-foreground)", fontSize: 12 };

type DailyTotal = { day: string; revenue_paise: number; order_count: number };

export function DashboardTrendChart({ data }: { data: DailyTotal[] }) {
  const [metric, setMetric] = useState<(typeof metrics)[number]>(metrics[0]);
  const gradient = useId();
  const isRevenue = metric.key === "revenue_paise";
  const total = data.reduce((sum, day) => sum + day[metric.key], 0);
  const first = data[0];
  const last = data.at(-1);
  const hasActivity = data.some(day => day.order_count || day.revenue_paise);

  return (
    <section aria-label="Daily performance" className="flex min-w-0 flex-col gap-5 rounded-2xl border border-border bg-white p-5 shadow-sm">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-muted-foreground">Daily {metric.label.toLowerCase()}</h2>
          <p className="mt-1 text-2xl font-bold tracking-tight text-primary tabular-nums">
            {isRevenue ? formatPrice(total) : total.toLocaleString("en-IN")}
          </p>
          {first && last && <p className="mt-1 text-xs text-muted-foreground">{fullDate.formatRange(new Date(first.day), new Date(last.day))}</p>}
        </div>
        <div role="group" aria-label="Chart metric" className={switchGroup}>
          {metrics.map(option => (
            <button key={option.key} type="button" aria-pressed={metric === option} onClick={() => setMetric(option)}
              className={switchTab}>
              {option.label}
            </button>
          ))}
        </div>
      </header>
      {hasActivity ? (
        <div className="min-h-52 flex-1">
          <ResponsiveContainer width="100%" height="100%" minHeight={208}>
            <AreaChart data={data} accessibilityLayer title={`Daily ${metric.label.toLowerCase()}`} margin={{ top: 8, right: 22, bottom: 2, left: 0 }}>
              <defs>
                <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={metric.color} stopOpacity={0.16} />
                  <stop offset="100%" stopColor={metric.color} stopOpacity={0.015} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="var(--border)" strokeOpacity={0.5} />
              <YAxis width={48} axisLine={false} tickLine={false} tick={tick} tickCount={4}
                allowDecimals={false} domain={[0, "auto"]}
                tickFormatter={value => isRevenue ? `₹${compact.format(value / 100)}` : compact.format(value)} />
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={tick} tickMargin={10}
                interval="preserveStartEnd" minTickGap={35} tickFormatter={day => dayLabel.format(new Date(day))} />
              <Tooltip cursor={{ stroke: metric.color, strokeOpacity: 0.25 }} content={({ active, payload }) => {
                const day: DailyTotal | undefined = payload?.[0]?.payload;
                if (!active || !day) return null;
                return (
                  <div className="rounded-lg border border-border bg-white px-3 py-2 text-xs text-primary shadow-md">
                    <p className="mb-1 font-semibold">{fullDate.format(new Date(day.day))}</p>
                    <p>Revenue · {formatPrice(day.revenue_paise)}</p>
                    <p>Orders · {day.order_count.toLocaleString("en-IN")}</p>
                  </div>
                );
              }} />
              <Area dataKey={metric.key} type="monotone" stroke={metric.color} strokeWidth={2}
                fill={`url(#${gradient})`} dot={data.length === 1} activeDot={{ r: 4 }} isAnimationActive={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      ) : (
        <p className="grid min-h-52 place-items-center text-sm text-muted-foreground">No orders or revenue in this period.</p>
      )}
    </section>
  );
}
