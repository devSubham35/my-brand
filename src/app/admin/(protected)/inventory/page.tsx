import Link from "next/link";
import { Search } from "lucide-react";

import { ListPagination } from "@/components/admin/list-controls";
import { Notice, PageHeader } from "@/components/common/page-header";
import { InventoryMovementsDataTable } from "@/features/admin/inventory/components/inventory-movements-table";
import { StockAdjustment } from "@/features/admin/inventory/components/stock-adjustment";
import { listPage, listPageSize, listSearch } from "@/lib/admin-list";
import { requireAdminPage } from "@/server/admin/auth";
import { listInventory, listInventoryMovements } from "@/server/admin/service";

export const dynamic = "force-dynamic";

type Query = { view?: string; page?: string; pageSize?: string; q?: string; error?: string; saved?: string };

export default async function InventoryPage({ searchParams }: { searchParams: Promise<Query> }) {
  await requireAdminPage();
  const query = await searchParams;
  const page = listPage(query.page);
  const pageSize = listPageSize(query.pageSize);
  const search = listSearch(query.q);
  const history = query.view === "history" || (!query.view && page > 1);
  const items = history ? [] : await listInventory(search, pageSize, (page - 1) * pageSize);
  const movements = history ? await listInventoryMovements(pageSize, (page - 1) * pageSize, search) : [];

  return <>
    <PageHeader title="Inventory" />
    <Notice error={query.error} saved={query.saved} />
    <section className="min-w-0 overflow-hidden rounded-2xl border border-border bg-white shadow-sm">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-4 py-3 sm:px-5">
        <nav aria-label="Inventory view" className="flex rounded-lg bg-muted p-1">
          {["Stock", "History"].map(label => (
            <Link key={label} href={{ pathname: "/admin/inventory", query: { ...(label === "History" && { view: "history" }), ...(search && { q: search }) } }}
              aria-current={history === (label === "History") ? "page" : undefined}
              className="rounded-md px-4 py-1.5 text-sm font-semibold text-muted-foreground aria-[current=page]:bg-white aria-[current=page]:text-primary aria-[current=page]:shadow-sm">
              {label}
            </Link>
          ))}
        </nav>
        <form action="/admin/inventory" role="search" className="flex w-full items-center gap-2 sm:w-auto">
          {history && <input type="hidden" name="view" value="history" />}
          <div className="flex min-w-0 flex-1 items-center rounded-lg border border-border px-2 focus-within:ring-2 focus-within:ring-ring">
            <input key={search} type="search" name="q" defaultValue={search} aria-label={history ? "Search stock history" : "Search products"} placeholder="Product name or SKU" className="h-9 w-full min-w-0 bg-transparent px-1 text-sm outline-none" />
            <button aria-label="Search" className="grid size-8 shrink-0 place-items-center rounded-md hover:bg-muted"><Search size={16} /></button>
          </div>
          {search && <Link href={history ? "?view=history" : "/admin/inventory"} className="text-sm underline">Clear</Link>}
        </form>
      </header>
      {history ? <div className="admin-movement-history">
        <InventoryMovementsDataTable data={movements.map(movement => ({
          id: movement.id, productName: movement.product_name, quantityChange: movement.quantity_change,
          previousQuantity: movement.previous_quantity, newQuantity: movement.new_quantity, reason: movement.reason,
          adminEmail: movement.admin_email, createdAt: movement.created_at.toISOString(),
        }))} />
        <ListPagination view="history" page={page} pageSize={pageSize} total={movements[0]?.total_count ?? 0} />
      </div> : (
        <table className="w-full text-left text-sm">
          <caption className="sr-only">Current product stock, lowest available quantity first</caption>
          <thead className="bg-background text-xs text-muted-foreground">
            <tr><th className="px-3 py-3 sm:px-5">Product</th><th className="text-right">Available</th><th className="hidden px-5 sm:table-cell">Status</th><th><span className="sr-only">Action</span></th></tr>
          </thead>
          <tbody className="divide-y divide-border">
            {items.map(item => {
              const out = item.available_quantity <= 0;
              const low = item.available_quantity <= item.low_stock_threshold;
              const badge = <span className={`inline-flex whitespace-nowrap rounded-md px-2 py-1 text-xs font-semibold ${out ? "bg-rose-50 text-rose-800" : low ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-800"}`}>{out ? "Out of stock" : low ? "Low stock" : "In stock"}</span>;
              return <tr key={item.id}>
                <th scope="row" className="px-3 py-3 font-semibold text-primary sm:px-5">
                  <span className="block wrap-anywhere">{item.name}</span>
                  <span className="block wrap-anywhere text-xs font-normal text-muted-foreground">{item.sku}</span>
                  <span className="mt-1 block sm:hidden">{badge}</span>
                </th>
                <td className="text-right text-base font-bold text-primary tabular-nums">{item.available_quantity}</td>
                <td className="hidden px-5 sm:table-cell">{badge}</td>
                <td className="px-2 text-right sm:px-5"><StockAdjustment item={item} /></td>
              </tr>;
            })}
            {!items.length && <tr><td colSpan={4} className="p-6 text-center text-muted-foreground">No products found.</td></tr>}
          </tbody>
        </table>
      )}
      {!history && (page > 1 || (items[0]?.total_count ?? 0) > pageSize) &&
        <ListPagination view="stock" page={page} pageSize={pageSize} total={items[0]?.total_count ?? 0} />}
    </section>
  </>;
}
