"use client";

import { Tabs } from "radix-ui";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { formatPrice } from "@/lib/format";
import type { getDashboard } from "@/server/admin/service";

type ProductRow = Awaited<ReturnType<typeof getDashboard>>["productSales"][number];

const stockFilters = ["All", "In stock", "Out of stock", "Low stock"] as const;

function stockStatus(row: ProductRow) {
  if (!row.active) return { label: "Inactive", tone: "bg-stone-100 text-stone-700" };
  if (row.stock_quantity === 0) return { label: "Out of stock", tone: "bg-rose-100 text-rose-900" };
  if (row.low_stock) return { label: "Low stock", tone: "bg-amber-100 text-amber-900" };
  return { label: "In stock", tone: "bg-emerald-50 text-emerald-800" };
}

export function ProductPerformance({ rows }: { rows: ProductRow[] }) {
  return (
    <section aria-labelledby="product-performance-title" className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
      <header className="flex flex-wrap items-start justify-between gap-3 p-5">
        <h2 id="product-performance-title" className="font-semibold text-primary">Product performance</h2>
        <Link href="/admin/inventory" className="inline-flex items-center gap-1 rounded text-sm font-semibold text-primary underline-offset-4 hover:underline">
          Inventory <ArrowUpRight aria-hidden className="size-4" />
        </Link>
      </header>
      <Tabs.Root defaultValue="All">
        <Tabs.List aria-label="Filter products by stock" className="mx-4 mb-3 flex flex-wrap gap-1 rounded-lg bg-muted p-1">
          {stockFilters.map(filter => (
            <Tabs.Trigger key={filter} value={filter} className="min-h-8 flex-auto cursor-pointer rounded-md px-2 text-xs font-semibold whitespace-nowrap text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring data-[state=active]:bg-primary data-[state=active]:text-white">
              {filter}
            </Tabs.Trigger>
          ))}
        </Tabs.List>
        {stockFilters.map(filter => (
          <Tabs.Content key={filter} value={filter}>
            <PerformanceTable rows={filter === "All" ? rows : rows.filter(row => stockStatus(row).label === filter)} />
          </Tabs.Content>
        ))}
      </Tabs.Root>
    </section>
  );
}

function PerformanceTable({ rows }: { rows: ProductRow[] }) {
  if (!rows.length) {
    return <p className="border-t border-border p-5 text-sm text-muted-foreground">No products to show for this filter.</p>;
  }

  return (
    <div className="max-h-80 overflow-auto" tabIndex={0} role="region" aria-label="Product sales and current stock">
      <table className="w-full min-w-80 border-collapse text-sm">
        <caption className="sr-only">Sales in the selected period and current physical stock, with low-stock products first</caption>
        <thead className="sticky top-0 bg-secondary text-xs text-primary">
          <tr>
            <th scope="col" className="px-4 py-2.5 text-left">Product</th>
            <th scope="col" className="px-2 text-right">Sold</th>
            <th scope="col" className="px-2 text-right">Sales</th>
            <th scope="col" className="px-4 text-right whitespace-nowrap">On hand</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border/70">
          {rows.map(row => {
            const status = stockStatus(row);
            return (
              <tr key={row.id}>
                <th scope="row" className="px-4 py-3 text-left font-semibold text-primary">
                  <span className="block wrap-anywhere">{row.name}</span>
                  <span className={`mt-1 inline-block whitespace-nowrap rounded-md px-1.5 py-0.5 text-xs font-medium ${status.tone}`}>{status.label}</span>
                </th>
                <td className="px-2 text-right tabular-nums">{row.units}</td>
                <td className="px-2 text-right whitespace-nowrap tabular-nums">{formatPrice(row.revenue_paise)}</td>
                <td className="px-4 text-right font-semibold tabular-nums">{row.stock_quantity}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
